// สร้างไอเดียและ storyboard ด้วย Claude API (key อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น)
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { SUPABASE_URL, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY, ALLOWED_EMAILS } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !(GEMINI_API_KEY || ANTHROPIC_API_KEY) || !ALLOWED_EMAILS) {
    return res.status(500).json({ error: 'ยังตั้ง Environment Variables ไม่ครบ' });
  }
  try {
    const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: req.headers.authorization || '' }
    });
    if (!who.ok) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบใหม่' });
    const email = ((await who.json()).email || '').toLowerCase();
    const allowed = ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase());
    if (!allowed.includes(email)) return res.status(403).json({ error: 'บัญชีนี้ไม่มีสิทธิ์ใช้ AI' });

    const b = req.body || {};
    const clean = (v) => String(v || '').slice(0, 2000);
    if (!clean(b.brand).trim()) return res.status(400).json({ error: 'กรุณาใส่ชื่อแบรนด์' });
    const prompt = `คุณเป็นครีเอทีฟคอนเทนต์ ตอบเป็นภาษาไทย ข้อความธรรมดา ไม่ใช้ Markdown
แบรนด์: ${clean(b.brand)}
กลุ่มเป้าหมาย: ${clean(b.audience)}
น้ำเสียง: ${clean(b.tone)}
โจทย์: ${clean(b.topic)}
โพสต์ที่เคยได้ผลและตัวเลข: ${clean(b.history)}
ความยาวคลิป: ${clean(b.duration)} วินาที
เสนอ 3 ไอเดียสั้น ๆ พร้อมเหตุผล แล้วทำ storyboard ของไอเดียที่ดีที่สุด: Hook, แต่ละซีน (วินาที, ภาพ, มุมกล้อง, บทพูด, ข้อความบนจอ), CTA
จากนั้นบรรยายภาพ mockup ของซีนแรก ห้ามแต่งตัวเลขหรือคำอ้างเกี่ยวกับสินค้าที่ไม่ได้ให้มา`;

    // ถ้ามี GEMINI_API_KEY จะใช้ Gemini ก่อน
    if (GEMINI_API_KEY) {
      const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const g = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': GEMINI_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const out = await g.json();
      if (g.status === 429) return res.status(429).json({ error: 'ใช้โควตาฟรีเกินแล้ว รอสักครู่หรือลองพรุ่งนี้' });
      if (!g.ok) return res.status(502).json({ error: out.error?.message || 'Gemini ตอบกลับผิดพลาด' });
      const candidate = out.candidates?.[0];
      let answer = (candidate?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
      if (!answer) return res.status(502).json({ error: 'AI ไม่ได้ส่งข้อความกลับมา ลองใหม่อีกครั้ง' });
      if (candidate.finishReason === 'MAX_TOKENS') answer += '\n\n(ส่วนท้ายถูกตัด)';
      return res.status(200).json({ text: answer });
    }

    const ai = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'claude-sonnet-5-6',
        max_tokens: 6000,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await ai.json();
    if (!ai.ok) return res.status(502).json({ error: data.error?.message || 'AI ตอบกลับผิดพลาด' });
    let text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
    if (!text) return res.status(502).json({ error: 'AI ไม่ได้ส่งข้อความกลับมา ลองใหม่อีกครั้ง' });
    if (data.stop_reason === 'max_tokens') text += '\n\n(คำตอบยาวเกินกำหนด ส่วนท้ายถูกตัด)';
    return res.status(200).json({ text });
  } catch {
    return res.status(502).json({ error: 'ติดต่อบริการภายนอกไม่ได้ ลองใหม่อีกครั้ง' });
  }
}
