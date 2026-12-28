// ต่อกับ Canva ของผู้ใช้: ให้ Canva สร้างภาพ และส่งไฟล์ PPTX เข้าไปเป็นงานที่แก้ต่อได้
// สิทธิ์ของแต่ละคนเก็บเป็นคุกกี้ที่เข้ารหัสไว้ หน้าเว็บอ่านไม่ได้ จึงไม่ต้องมีฐานข้อมูลเพิ่ม
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';

const API = 'https://api.canva.com/rest/v1';
const SCOPE = 'asset:write design:content:write';
const RATIO = { '1:1': 'square', '4:5': 'portrait_4_5', '9:16': 'portrait', '16:9': 'landscape' };
const CHUNK = 3500; // คุกกี้หนึ่งตัวเก็บได้ราว 4 KB
const b64u = (b) => Buffer.from(b).toString('base64url');

const keyOf = () => createHash('sha256').update(process.env.CANVA_CLIENT_SECRET).digest();
function seal(data) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', keyOf(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(data)), c.final()]);
  return b64u(Buffer.concat([iv, c.getAuthTag(), body]));
}
function unseal(text) {
  try {
    const b = Buffer.from(text, 'base64url'), d = createDecipheriv('aes-256-gcm', keyOf(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString());
  } catch { return null; }
}

const cookies = (req) => Object.fromEntries(String(req.headers.cookie || '').split(/;\s*/).filter(Boolean).map((c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]));
const cookie = (name, value, age) => `${name}=${value}; Path=/api/canva; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const tokenOf = (jar) => unseal([0, 1, 2, 3].map((i) => jar[`canva_t${i}`] || '').join(''));
// เขียนครบทุกช่องเสมอ เศษของสิทธิ์ชุดก่อนจะได้ไม่ปนกับชุดใหม่
const tokenCookies = (data) => { const text = data ? seal(data) : ''; return [0, 1, 2, 3].map((i) => { const part = text.slice(i * CHUNK, (i + 1) * CHUNK); return cookie(`canva_t${i}`, part, part ? 15552000 : 0); }); };

const homeOf = (req) => `https://${req.headers['x-forwarded-host'] || req.headers.host}/api/canva`;
async function grant(params) {
  const { CANVA_CLIENT_ID: id, CANVA_CLIENT_SECRET: secret } = process.env;
  const r = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw Object.assign(new Error(d.message || d.error_description || d.error || `Canva ตอบกลับ ${r.status}`), { status: r.status });
  return { access: d.access_token, refresh: d.refresh_token, until: Date.now() + (d.expires_in || 14400) * 1000 };
}

const SAY = {
  credit_quota_exceeded: 'เครดิต AI ของ Canva หมดแล้ว',
  app_credit_quota_exceeded: 'เครดิต AI ของ Canva สำหรับแอปนี้หมดแล้ว',
  permission_denied: 'บัญชี Canva นี้ยังไม่ได้รับสิทธิ์ใช้คำสั่งนี้',
  missing_scope: 'แอป Canva ยังไม่ได้เปิดสิทธิ์ asset:write และ design:content:write',
  model_capacity_reached: 'ตัวสร้างภาพของ Canva มีคนใช้เยอะ',
  too_many_requests: 'ส่งคำขอให้ Canva ถี่เกินไป',
  asset_not_found: 'ไม่พบภาพนี้ใน Canva',
  file_too_big: 'ภาพใหญ่เกินกว่าที่ Canva รับ',
  bad_input: 'Canva แยกชิ้นภาพนี้ไม่ได้',
  unsafe_input: 'Canva ไม่รับโจทย์ภาพนี้'
};
const words = (e, status) => SAY[e?.code] || e?.message || `Canva ตอบกลับ ${status}`;

// Canva ส่งผู้ใช้กลับมาที่นี่หลังกดอนุญาต หน้าต่างนี้บอกผลแล้วปิดตัวเอง
async function comeBack(req, res) {
  const jar = cookies(req), saved = jar.canva_s && unseal(jar.canva_s), q = req.query || {};
  let note = 'เชื่อม Canva แล้ว กลับไปที่เว็บได้เลย', good = false, set = [cookie('canva_s', '', 0)];
  try {
    if (q.error) throw new Error('ยังไม่ได้กดอนุญาตใน Canva');
    if (!saved || saved.until < Date.now() || !q.code || q.state !== saved.state) throw new Error('คำขอเชื่อมหมดอายุ กดเชื่อม Canva ใหม่อีกครั้ง');
    const t = await grant({ grant_type: 'authorization_code', code: String(q.code), code_verifier: saved.verifier, redirect_uri: homeOf(req) });
    set = set.concat(tokenCookies({ ...t, email: saved.email }));
    good = true;
  } catch (e) { note = `เชื่อม Canva ไม่สำเร็จ: ${e.message}`; }
  res.setHeader('Set-Cookie', set);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const safe = note.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return res.status(good ? 200 : 400).send(`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Canva</title><body style="font:18px/1.6 sans-serif;padding:32px"><p>${safe}</p><p><a href="/#mockup">กลับไปที่เว็บ</a></p><script>new BroadcastChannel('canva').postMessage(${good});${good ? 'setTimeout(()=>window.close(),800)' : ''}</script></body></html>`);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const { SUPABASE_URL, SUPABASE_ANON_KEY, ALLOWED_EMAILS, CANVA_CLIENT_ID, CANVA_CLIENT_SECRET } = process.env;
  const configured = Boolean(CANVA_CLIENT_ID && CANVA_CLIENT_SECRET);
  if (req.method === 'GET' && configured) return comeBack(req, res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ALLOWED_EMAILS) return res.status(500).json({ error: 'ยังตั้ง Environment Variables ของระบบยืนยันตัวตนไม่ครบ' });

  try {
    const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: req.headers.authorization || '' } });
    if (!who.ok) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบใหม่' });
    const email = ((await who.json()).email || '').toLowerCase();
    if (!ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase()).includes(email)) return res.status(403).json({ error: 'บัญชีนี้ไม่มีสิทธิ์ใช้ Canva ผ่านเว็บนี้' });

    const action = String(req.query?.do || ''), body = req.body || {};
    if (!configured) return action === 'status' ? res.status(200).json({ configured, connected: false, redirect: homeOf(req) }) : res.status(500).json({ error: 'กรุณาตั้ง CANVA_CLIENT_ID และ CANVA_CLIENT_SECRET ใน Vercel' });

    if (action === 'start') {
      const state = b64u(randomBytes(24)), verifier = b64u(randomBytes(64));
      res.setHeader('Set-Cookie', cookie('canva_s', seal({ state, verifier, email, until: Date.now() + 600000 }), 600));
      const to = new URLSearchParams({ response_type: 'code', client_id: CANVA_CLIENT_ID, redirect_uri: homeOf(req), scope: SCOPE, state, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' });
      return res.status(200).json({ url: `https://www.canva.com/api/oauth/authorize?${to}` });
    }
    if (action === 'disconnect') {
      res.setHeader('Set-Cookie', tokenCookies(null));
      return res.status(200).json({ connected: false });
    }

    const token = tokenOf(cookies(req)), mine = token?.email === email;
    if (action === 'status') {
      // ต่ออายุสิทธิ์ที่นี่ที่เดียว เพราะรหัสต่ออายุของ Canva ใช้ได้ครั้งเดียว
      if (!mine) return res.status(200).json({ configured, connected: false, redirect: homeOf(req) });
      if (token.until - Date.now() > 20 * 60000) return res.status(200).json({ configured, connected: true, until: token.until });
      try {
        const next = await grant({ grant_type: 'refresh_token', refresh_token: token.refresh });
        res.setHeader('Set-Cookie', tokenCookies({ ...next, refresh: next.refresh || token.refresh, email }));
        return res.status(200).json({ configured, connected: true, until: next.until });
      } catch (e) {
        if (!(e.status >= 400 && e.status < 500) || e.status === 429) throw e;
        res.setHeader('Set-Cookie', tokenCookies(null));
        return res.status(200).json({ configured, connected: false, redirect: homeOf(req) });
      }
    }
    if (!mine) return res.status(401).json({ error: 'ยังไม่ได้เชื่อม Canva', code: 'not_connected' });

    const canva = async (path, init = {}) => {
      const r = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${token.access}`, ...init.headers } });
      return { r, d: await r.json().catch(() => ({})) };
    };
    const fail = ({ r, d }) => res.status(r.status === 401 ? 409 : r.status).json({ error: r.status === 401 ? 'สิทธิ์ของ Canva หมดอายุ กดเชื่อม Canva ใหม่' : words(d, r.status), code: r.status === 401 ? 'not_connected' : d.code || '' });
    const id = String(body.id || '');
    if (/Status$/.test(action) && !/^[\w-]{1,100}$/.test(id)) return res.status(400).json({ error: 'ไม่พบงานที่ขอ' });

    if (action === 'image') {
      const prompt = String(body.prompt || '').trim().slice(0, 9000);
      if (!prompt) return res.status(400).json({ error: 'กรุณาระบุ prompt สำหรับสร้างภาพ' });
      const out = await canva('/image-generations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, idempotency_key: randomUUID(), aspect_ratio: RATIO[body.aspect_ratio] || 'square', asset_upload: { type: 'none' } }) });
      return out.r.ok && out.d.job ? res.status(200).json({ id: out.d.job.id }) : fail(out);
    }
    if (action === 'imageStatus') {
      const out = await canva(`/image-generations/${id}`);
      if (!out.r.ok) return fail(out);
      const { status, error, result } = out.d.job || {};
      if (status === 'in_progress') return res.status(202).json({ status });
      if (status !== 'success' || !result?.image?.url) return res.status(422).json({ error: words(error, 'ว่าไม่ได้ภาพ'), code: error?.code || '' });
      // ส่งภาพผ่านเซิร์ฟเวอร์เป็นสตรีม หน้าเว็บจึงนำไปวาดต่อได้และไม่ติดขนาดสูงสุดของคำตอบ
      const pic = await fetch(result.image.url);
      if (!pic.ok || !/^image\//.test(pic.headers.get('content-type') || '')) return res.status(502).json({ error: 'รับภาพจาก Canva ไม่สำเร็จ' });
      res.setHeader('Content-Type', pic.headers.get('content-type'));
      res.status(200);
      return Readable.fromWeb(pic.body).on('error', () => res.destroy()).pipe(res);
    }
    const title = [...Buffer.from(String(req.headers['x-title'] || ''), 'base64').toString('utf8')].slice(0, 50).join('') || 'Mockup';
    if (action === 'asset') {
      if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'ไม่ได้รับไฟล์ภาพ' });
      const out = await canva('/asset-uploads', { method: 'POST', body: req.body, headers: { 'Content-Type': 'application/octet-stream', 'Asset-Upload-Metadata': JSON.stringify({ name_base64: Buffer.from(title).toString('base64') }) } });
      return out.r.ok && out.d.job ? res.status(200).json({ id: out.d.job.id }) : fail(out);
    }
    if (action === 'assetStatus') {
      const out = await canva(`/asset-uploads/${id}`);
      if (!out.r.ok) return fail(out);
      const { status, error, asset } = out.d.job || {};
      if (status === 'in_progress') return res.status(202).json({ status });
      return status === 'success' && asset?.id ? res.status(200).json({ asset: asset.id }) : res.status(422).json({ error: words(error, 'ว่ารับภาพไม่ได้'), code: error?.code || '' });
    }
    // แยกภาพแบนเป็นงานที่แก้ได้ทีละชิ้น (Magic Layers)
    if (action === 'layers') {
      if (!/^[\w-]{1,100}$/.test(id)) return res.status(400).json({ error: 'ไม่พบภาพที่จะแยกชิ้น' });
      const out = await canva('/image-to-design-imports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: { asset_id: id }, title: String(body.title || 'Mockup').slice(0, 200) }) });
      return out.r.ok && out.d.job ? res.status(200).json({ id: out.d.job.id }) : fail(out);
    }
    if (action === 'layersStatus') {
      const out = await canva(`/image-to-design-imports/${id}`);
      if (!out.r.ok) return fail(out);
      const { status, error, result } = out.d.job || {};
      if (status === 'in_progress') return res.status(202).json({ status });
      const url = result?.design?.urls?.edit_url;
      return status === 'success' && url ? res.status(200).json({ url }) : res.status(422).json({ error: words(error, 'ว่าแยกชิ้นไม่ได้'), code: error?.code || '' });
    }
    if (action === 'import') {
      if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'ไม่ได้รับไฟล์งาน' });
      const out = await canva('/imports', {
        method: 'POST', body: req.body,
        headers: { 'Content-Type': 'application/octet-stream', 'Import-Metadata': JSON.stringify({ title_base64: Buffer.from(title).toString('base64'), mime_type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }) }
      });
      return out.r.ok && out.d.job ? res.status(200).json({ id: out.d.job.id }) : fail(out);
    }
    if (action === 'importStatus') {
      const out = await canva(`/imports/${id}`);
      if (!out.r.ok) return fail(out);
      const { status, error, result } = out.d.job || {};
      if (status === 'in_progress') return res.status(202).json({ status });
      const url = result?.designs?.[0]?.urls?.edit_url;
      return status === 'success' && url ? res.status(200).json({ url }) : res.status(422).json({ error: words(error, 'ว่านำเข้าไม่ได้'), code: error?.code || '' });
    }
    return res.status(400).json({ error: 'ไม่รู้จักคำสั่งนี้' });
  } catch (e) {
    return res.status(502).json({ error: e.message || 'ติดต่อ Canva ไม่ได้' });
  }
}
