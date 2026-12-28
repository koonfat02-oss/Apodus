// ค้นภาพอ้างอิงจาก Google Images (SerpApi หรือ Serper.dev), Pinterest API v5, Unsplash และ Pixabay
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const {
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    ALLOWED_EMAILS,
    SERPAPI_API_KEY,
    SERPER_API_KEY,
    UNSPLASH_ACCESS_KEY,
    PIXABAY_API_KEY,
    PINTEREST_ACCESS_TOKEN
  } = process.env;

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ALLOWED_EMAILS) {
    return res.status(500).json({ error: 'ยังตั้ง Environment Variables ไม่ครบ' });
  }

  try {
    const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: req.headers.authorization || '' }
    });
    if (!who.ok) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบใหม่' });
    const email = ((await who.json()).email || '').toLowerCase();
    if (!ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase()).includes(email)) {
      return res.status(403).json({ error: 'บัญชีนี้ไม่มีสิทธิ์' });
    }

    if (req.query.img) return await sendImage(String(req.query.img), res);

    const rawQ = String(req.query.q || '').slice(0, 100).trim();
    if (!rawQ) return res.status(400).json({ error: 'กรุณาพิมพ์คำค้นหา' });
    const q = encodeURIComponent(rawQ);

    // google บอกหน้าเว็บว่าต้องสลับไปใช้ Openverse หรือไม่ และเพราะอะไร
    let google = SERPAPI_API_KEY || SERPER_API_KEY ? 'ok' : 'missing';
    const fromGoogle = async () => {
      try {
        if (SERPAPI_API_KEY) return await fromSerpApi(rawQ, SERPAPI_API_KEY);
      } catch (e) { google = e.message === 'quota' || e.message === 'key' ? e.message : 'failed'; }
      if (!SERPER_API_KEY) return null;
      try { const list = await fromSerper(rawQ, SERPER_API_KEY); google = 'ok'; return list; } catch { if (google === 'ok') google = 'failed'; return null; }
    };
    const lists = await Promise.all([
      fromGoogle(),
      PINTEREST_ACCESS_TOKEN ? fromPinterest(rawQ, PINTEREST_ACCESS_TOKEN).catch(() => null) : null,
      UNSPLASH_ACCESS_KEY ? fromUnsplash(q, UNSPLASH_ACCESS_KEY).catch(() => null) : null,
      PIXABAY_API_KEY ? fromPixabay(q, PIXABAY_API_KEY).catch(() => null) : null
    ]);

    const photos = [];
    for (let n = 0; n < 16; n++) for (const list of lists) if (list?.[n]) photos.push(list[n]);
    return res.status(200).json({ photos, google });
  } catch {
    return res.status(502).json({ error: 'ติดต่อบริการค้นภาพไม่ได้' });
  }
}

// ส่งภาพย่อผ่านเซิร์ฟเวอร์ เพราะเว็บต้นทางไม่ยอมให้หน้าเว็บอื่นอ่านพิกเซลไปใช้เป็นภาพอ้างอิง
// รับเฉพาะโฮสต์ของบริการค้นภาพที่ใช้อยู่ เพื่อไม่ให้ถูกใช้ยิงไปที่อื่น
const IMAGE_HOSTS = /^(encrypted-tbn\d\.gstatic\.com|images\.unsplash\.com|plus\.unsplash\.com|i\.pinimg\.com)$/;
async function sendImage(link, res) {
  let url;
  try { url = new URL(link); } catch { return res.status(400).json({ error: 'ลิงก์ภาพไม่ถูกต้อง' }); }
  const serpThumb = url.hostname === 'serpapi.com' && /^\/searches\/[\w-]+\/images\/[\w.-]+$/.test(url.pathname) && !url.search;
  if (url.protocol !== 'https:' || url.port || !(serpThumb || IMAGE_HOSTS.test(url.hostname))) return res.status(400).json({ error: 'ไม่รองรับภาพจากเว็บนี้' });
  const r = await fetch(url, { redirect: 'error' });
  const type = r.headers.get('content-type') || '';
  if (!r.ok || !/^image\/(jpeg|png|webp|gif|avif)/.test(type) || Number(r.headers.get('content-length')) > 4e6) return res.status(502).json({ error: 'เปิดภาพต้นทางไม่ได้' });
  const body = Buffer.from(await r.arrayBuffer());
  if (body.length > 4e6) return res.status(502).json({ error: 'ภาพต้นทางใหญ่เกินไป' });
  res.setHeader('Content-Type', type);
  return res.status(200).send(body);
}

// SerpApi Google Images (แพ็กเกจฟรี 250 ครั้งต่อเดือน นับเฉพาะครั้งที่ค้นสำเร็จ)
async function fromSerpApi(rawQ, apiKey) {
  const params = new URLSearchParams({ engine: 'google_images', q: rawQ, gl: 'th', hl: 'th', safe: 'active', api_key: apiKey });
  const r = await fetch(`https://serpapi.com/search.json?${params}`, { signal: AbortSignal.timeout(20000) });
  if (r.status === 429) throw new Error('quota');
  if (r.status === 401 || r.status === 403) throw new Error('key');
  if (!r.ok) throw new Error('failed');
  const data = await r.json();
  return (data.images_results || []).filter((p) => p.thumbnail).slice(0, 16).map((p) => ({
    src: p.thumbnail,
    url: p.link || p.original,
    by: `${String(p.title || 'Ref').slice(0, 48)} (${p.source ? `${p.source} / ` : ''}Google)`
  }));
}

// Serper.dev Google Images API (ฟรี 2,500 ครั้ง ไม่ต้องผูกบัตร; เน้นผลลัพธ์ไทยและติดรูปจาก Pinterest ด้วย)
async function fromSerper(rawQ, apiKey) {
  const r = await fetch('https://google.serper.dev/images', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      q: rawQ,
      gl: 'th',
      hl: 'th',
      num: 12
    })
  });
  if (!r.ok) throw new Error('serper');
  const data = await r.json();
  return (data.images || []).slice(0, 12).map((p) => {
    const src = p.thumbnailUrl;
    if (!src) return null;
    const sourceLabel = p.source ? `${p.source} / Google` : 'Google Images';
    return {
      src,
      url: p.link || p.imageUrl || `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(rawQ)}`,
      by: `${(p.title || 'Ref').slice(0, 48)} (${sourceLabel})`,
      w: p.thumbnailWidth, h: p.thumbnailHeight
    };
  }).filter(Boolean);
}

// Pinterest API v5 (ตัวเลือกเสริม — ค้นจาก pins ในบัญชีตัวเองเท่านั้น)
async function fromPinterest(rawQ, token) {
  const r = await fetch(`https://api.pinterest.com/v5/search/pins?query=${encodeURIComponent(rawQ)}&page_size=9`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!r.ok) throw new Error('pinterest');
  const data = await r.json();
  return (data.items || []).map((p) => {
    const imgs = p.media?.images || {};
    const pick = imgs['400x300'] || imgs['600x'] || imgs['1200x'] || Object.values(imgs)[0];
    if (!pick?.url) return null;
    return {
      src: pick.url,
      url: p.link || `https://www.pinterest.com/pin/${p.id}/`,
      by: `${p.title || 'Pin'} / Pinterest`
    };
  }).filter(Boolean);
}

async function fromUnsplash(q, key) {
  const r = await fetch(`https://api.unsplash.com/search/photos?query=${q}&per_page=9`, {
    headers: { Authorization: `Client-ID ${key}` }
  });
  if (!r.ok) throw new Error('unsplash');
  return (await r.json()).results.map((p) => ({
    src: p.urls.small,
    url: `${p.links.html}?utm_source=content_studio&utm_medium=referral`,
    by: `${p.user.name} / Unsplash`
  }));
}

// Pixabay กำหนดให้แคชผล 24 ชั่วโมง และไม่ให้ลิงก์รูปตรง จึงดาวน์โหลดที่เซิร์ฟเวอร์
const cache = new Map();
async function fromPixabay(q, key) {
  const saved = cache.get(q);
  if (saved && Date.now() - saved.at < 86400000) return saved.list;
  const r = await fetch(`https://pixabay.com/api/?key=${key}&q=${q}&per_page=9&safesearch=true&image_type=all`);
  if (!r.ok) throw new Error('pixabay');
  const list = await Promise.all((await r.json()).hits.map(async (p) => {
    const img = await fetch(p.webformatURL.replace('_640', '_340'));
    if (!img.ok) return null;
    const data = Buffer.from(await img.arrayBuffer()).toString('base64');
    return { src: `data:${img.headers.get('content-type') || 'image/jpeg'};base64,${data}`, url: p.pageURL, by: `${p.user} / Pixabay` };
  }));
  const found = list.filter(Boolean);
  cache.set(q, { at: Date.now(), list: found });
  return found;
}
