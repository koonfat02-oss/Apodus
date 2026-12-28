// สร้างภาพด้วย Cloudflare Workers AI (FLUX.2 klein ใช้ภาพอ้างอิงได้)
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    ALLOWED_EMAILS,
    CF_ACCOUNT_ID,
    CF_API_TOKEN,
    CLOUDFLARE_IMAGE_MODEL
  } = process.env;

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ALLOWED_EMAILS) {
    return res.status(500).json({ error: 'ยังตั้ง Environment Variables ของระบบยืนยันตัวตนไม่ครบ' });
  }
  if (!(CF_ACCOUNT_ID && CF_API_TOKEN)) {
    return res.status(500).json({ error: 'กรุณาตั้ง CF_ACCOUNT_ID และ CF_API_TOKEN ใน Vercel' });
  }

  try {
    const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: req.headers.authorization || '' }
    });
    if (!who.ok) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบใหม่' });
    const email = ((await who.json()).email || '').toLowerCase();
    const allowed = ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase());
    if (!allowed.includes(email)) return res.status(403).json({ error: 'บัญชีนี้ไม่มีสิทธิ์สร้างภาพ' });

    const { prompt, refs = [], best = false } = req.body || {};
    const cleanPrompt = String(prompt || '').trim().slice(0, 8000);
    if (!cleanPrompt) return res.status(400).json({ error: 'กรุณาระบุ prompt สำหรับสร้างภาพ' });

    // FLUX.2 klein รับ multipart และภาพอ้างอิงได้สูงสุด 4 ภาพ (แต่ละภาพต้องเล็กกว่า 512x512)
    // best = ภาพหลักของโพสต์ ใช้รุ่น 9B ที่เข้าใจฉากซับซ้อนกว่า ถ้าใช้ไม่ได้จึงกลับไปรุ่น 4B
    const FAMILY = '@cf/black-forest-labs/flux-2-klein-', fixed = /flux-2/.test(CLOUDFLARE_IMAGE_MODEL || '') ? CLOUDFLARE_IMAGE_MODEL : '';
    const models = fixed ? [fixed] : best ? [`${FAMILY}9b`, `${FAMILY}4b`] : [`${FAMILY}4b`];
    const size = { '1:1': [1024, 1024], '4:5': [896, 1120], '9:16': [720, 1280], '16:9': [1280, 720] }[req.body.aspect_ratio] || [1024, 1024];
    const form = new FormData();
    form.append('prompt', cleanPrompt.slice(0, 2048));
    form.append('width', String(size[0]));
    form.append('height', String(size[1]));
    (Array.isArray(refs) ? refs.slice(0, 4) : []).forEach((d, i) => {
      const bytes = Buffer.from(String(d).replace(/^data:image\/[\w+.-]+;base64,/, ''), 'base64');
      form.append(`input_image_${i}`, new Blob([bytes], { type: 'image/jpeg' }), `ref${i}.jpg`);
    });
    let r, data, model;
    for (model of models) {
      r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/${model}`, {
        method: 'POST', headers: { Authorization: `Bearer ${CF_API_TOKEN}` }, body: form
      });
      data = await r.json().catch(() => ({}));
      if (r.ok && data.result?.image) break;
    }
    if (!r.ok) return res.status(r.status).json({ error: data.errors?.[0]?.message || `Cloudflare AI error (${r.status})` });
    const b64 = data.result?.image;
    if (!b64) return res.status(502).json({ error: 'Cloudflare ไม่ได้ส่งรูปกลับมา' });
    const mime = b64.startsWith('iVBOR') ? 'image/png' : 'image/jpeg';
    return res.status(200).json({ image: `data:${mime};base64,${b64}`, provider: 'cloudflare', model });
  } catch (e) {
    return res.status(502).json({ error: e.message || 'ติดต่อบริการสร้างภาพไม่ได้' });
  }
}
