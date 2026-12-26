// สร้างภาพประกอบซีนด้วย Cloudflare Workers AI
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { SUPABASE_URL, SUPABASE_ANON_KEY, ALLOWED_EMAILS, CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ALLOWED_EMAILS || !CF_ACCOUNT_ID || !CF_API_TOKEN) {
    return res.status(500).json({ error: 'ยังตั้ง Environment Variables ไม่ครบ' });
  }
  try {
    const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: req.headers.authorization || '' } });
    if (!who.ok) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบใหม่' });
    const email = ((await who.json()).email || '').toLowerCase();
    if (!ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase()).includes(email)) return res.status(403).json({ error: 'บัญชีนี้ไม่มีสิทธิ์ใช้ AI' });
    const prompt = String(req.body?.prompt || '').slice(0, 1800);
    if (!prompt) return res.status(400).json({ error: 'ไม่มีคำบรรยายภาพ' });

    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CF_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, steps: 4 })
    });
    const data = await r.json();
    if (!r.ok || !data.result?.image) return res.status(r.status === 429 ? 429 : 502).json({ error: data.errors?.[0]?.message || 'สร้างภาพไม่สำเร็จ' });
    return res.status(200).json({ image: `data:image/jpeg;base64,${data.result.image}` });
  } catch {
    return res.status(502).json({ error: 'ติดต่อบริการสร้างภาพไม่ได้' });
  }
}
