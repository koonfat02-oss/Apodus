// สร้างภาพโฆษณา / Storyboard ด้วย Gemini Nano Banana (หลัก)
// รองรับ Cloudflare Workers AI เป็นตัวช่วย/Fallback ถ้าตั้งตัวแปรไว้
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    ALLOWED_EMAILS,
    GEMINI_API_KEY,
    GEMINI_IMAGE_MODEL,
    CF_ACCOUNT_ID,
    CF_API_TOKEN,
    CLOUDFLARE_IMAGE_MODEL
  } = process.env;

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ALLOWED_EMAILS) {
    return res.status(500).json({ error: 'ยังตั้ง Environment Variables ของระบบยืนยันตัวตนไม่ครบ' });
  }
  if (!GEMINI_API_KEY && !(CF_ACCOUNT_ID && CF_API_TOKEN)) {
    return res.status(500).json({ error: 'กรุณาตั้ง GEMINI_API_KEY (หรือ Cloudflare Variables) ใน Vercel' });
  }

  try {
    const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: req.headers.authorization || '' }
    });
    if (!who.ok) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบใหม่' });
    const email = ((await who.json()).email || '').toLowerCase();
    const allowed = ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase());
    if (!allowed.includes(email)) return res.status(403).json({ error: 'บัญชีนี้ไม่มีสิทธิ์สร้างภาพ' });

    const { prompt, provider = 'gemini', refs = [], aspect_ratio = '1:1' } = req.body || {};
    const cleanPrompt = String(prompt || '').trim().slice(0, 4000);
    if (!cleanPrompt) return res.status(400).json({ error: 'กรุณาระบุ prompt สำหรับสร้างภาพ' });

    const usesRefs=Array.isArray(refs)&&refs.length>0;
    if (usesRefs && (!GEMINI_API_KEY || provider==='cloudflare')) return res.status(400).json({error:'งานที่ใช้ภาพอ้างอิงต้องตั้งค่า Gemini และเลือก Nano Banana'});
    if (usesRefs && refs.length>4) return res.status(400).json({error:'รองรับภาพอ้างอิงสูงสุด 4 รูป'});
    const hasGemini = Boolean(GEMINI_API_KEY);
    const hasCF = Boolean(CF_ACCOUNT_ID && CF_API_TOKEN);

    // ฟังก์ชันเรียก Gemini Nano Banana Image Generation API
    const callGemini = async () => {
      const model = GEMINI_IMAGE_MODEL || 'gemini-nano-banana-2.1';
      const refParts = (Array.isArray(refs) ? refs.slice(0, 4) : []).map((d) => ({
        inline_data: { mime_type: String(d).match(/^data:(image\/(?:jpeg|webp|png));/i)?.[1] || 'image/jpeg', data: String(d).replace(/^data:image\/\w+;base64,/, '') }
      }));

      const makeReq = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': GEMINI_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: cleanPrompt }, ...refParts] }],
          generationConfig: {
            responseModalities: ['IMAGE'],
            imageConfig: { aspectRatio: aspect_ratio, imageSize: '1K' }
          }
        })
      });

      let r = await makeReq();
      for (const wait of [2500, 6000]) {
        if (r.status !== 429 && r.status !== 503) break;
        await new Promise((ok) => setTimeout(ok, wait));
        r = await makeReq();
      }
      const out = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg = out.error?.message || `Gemini Image API error (${r.status})`;
        const err = new Error(msg);
        err.status = r.status;
        throw err;
      }
      const parts = out.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => !p.thought && (p.inlineData?.data || p.inline_data?.data));
      const inline = imgPart?.inlineData || imgPart?.inline_data;
      if (!inline?.data) throw new Error('Gemini ไม่ได้ส่งข้อมูลรูปภาพกลับมา');
      return {
        image: `data:${inline.mimeType || inline.mime_type || 'image/png'};base64,${inline.data}`,
        provider: 'gemini',
        model
      };
    };

    // ฟังก์ชันเรียก Cloudflare Workers AI (ใช้เป็นตัวเสริม/Fallback)
    const callCloudflare = async () => {
      const cfModel = CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/${cfModel}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${CF_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: cleanPrompt.slice(0, 1800), steps: 4 })
      });
      const contentType = r.headers.get('content-type') || '';
      if (!r.ok) {
        const errJson = contentType.includes('json') ? await r.json().catch(() => ({})) : {};
        throw new Error(errJson.errors?.[0]?.message || `Cloudflare AI error (${r.status})`);
      }
      if (contentType.includes('json')) {
        const data = await r.json();
        const b64 = data.result?.image;
        if (!b64) throw new Error('Cloudflare ไม่ได้ส่งรูปกลับมา');
        return { image: `data:image/jpeg;base64,${b64}`, provider: 'cloudflare', model: cfModel };
      }
      const buf = Buffer.from(await r.arrayBuffer());
      return { image: `data:${contentType || 'image/png'};base64,${buf.toString('base64')}`, provider: 'cloudflare', model: cfModel };
    };

    // เลือกลำดับการทำงานตาม provider:
    // 'gemini' (ค่าเริ่มต้น): ใช้ Nano Banana ก่อน -> ถ้าพลาดและมี Cloudflare ค่อย Fallback
    // 'cloudflare': ใช้ Cloudflare ก่อน -> ถ้าโควตาหมด/พลาดและมี Gemini ค่อย Fallback
    const order = usesRefs ? [callGemini] : provider === 'cloudflare'
      ? [hasCF && callCloudflare, hasGemini && callGemini].filter(Boolean)
      : [hasGemini && callGemini, hasCF && callCloudflare].filter(Boolean);

    let lastErr;
    for (const fn of order) {
      try {
        const result = await fn();
        return res.status(200).json(result);
      } catch (err) {
        lastErr = err;
      }
    }
    return res.status(lastErr?.status || 502).json({ error: lastErr?.message || 'สร้างภาพไม่สำเร็จ' });
  } catch (e) {
    return res.status(502).json({ error: e.message || 'ติดต่อบริการสร้างภาพไม่ได้' });
  }
}
