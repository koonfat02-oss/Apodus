// เชื่อม Canva: ให้ Canva สร้างภาพ และส่งงานเข้า Canva เป็นไฟล์ที่แก้ต่อได้ทุกชิ้น
(() => {
  const LIMIT = 4.2 * 1024 * 1024; // เซิร์ฟเวอร์รับไฟล์ได้ครั้งละไม่เกิน 4.5 MB
  const DRY = 'mcis_image_dry_v1';
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const fail = (d, status) => Object.assign(new Error(d.error || `ไม่สำเร็จ (${status})`), { code: d.code || '', status });
  const login = async () => {
    const session = window.sb && (await window.sb.auth.getSession()).data.session;
    if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
    return { Authorization: `Bearer ${session.access_token}` };
  };
  async function call(name, body, headers) {
    const raw = body instanceof Blob;
    const r = await fetch(`/api/canva?do=${name}`, { method: 'POST', headers: { ...await login(), 'Content-Type': raw ? 'application/octet-stream' : 'application/json', ...headers }, body: raw ? body : JSON.stringify(body || {}) });
    if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) return r.blob();
    const d = await r.json().catch(() => ({}));
    if (r.ok) return { ...d, busy: r.status === 202 };
    if (d.code === 'not_connected') { state = { ...state, connected: false }; shout(); }
    throw fail(d, r.status);
  }

  let state = null, asking = null;
  const shout = () => window.dispatchEvent(new CustomEvent('canvastate', { detail: state }));
  // ถามสถานะครั้งเดียวแล้วจำไว้จนใกล้หมดอายุ ล็อกข้ามแท็บเพราะการต่ออายุทำซ้ำไม่ได้
  function check(again) {
    if (!again && state && (!state.connected || state.until - Date.now() > 15 * 60000)) return Promise.resolve(state);
    asking ||= (async () => {
      const ask = () => call('status');
      try { state = await (navigator.locks ? navigator.locks.request('mcis-canva', ask) : ask()); shout(); return state; } finally { asking = null; }
    })();
    return asking;
  }
  const ready = () => check().then((s) => s.connected, () => false);

  // ต้องเปิดหน้าต่างทันทีที่กด ไม่อย่างนั้นเบราว์เซอร์จะบล็อก
  async function connect() {
    const w = window.open('', '_blank', 'width=720,height=800');
    try {
      const { url } = await call('start');
      if (w) w.location.href = url; else window.location.href = url;
    } catch (e) { w?.close(); throw e; }
  }
  const disconnect = async () => { await call('disconnect'); return check(true); };
  new BroadcastChannel('canva').onmessage = ({ data }) => { if (data) check(true).catch(() => {}); };

  async function finish(name, id, tries = 60) {
    for (let i = 0; i < tries; i++) {
      await wait(window.Canva.STEP * (i < 5 ? 1 : 2));
      const d = await call(name, { id });
      if (!d.busy) return d;
    }
    throw new Error('Canva ใช้เวลานานเกินไป ลองใหม่อีกครั้ง');
  }
  const patient = async (job) => {
    for (const ms of [4000, 12000]) { try { return await job(); } catch (e) { if (e.status !== 429) throw e; await wait(ms); } }
    return job();
  };
  const toData = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

  // แหล่งที่โควตาหมดแล้ววันนี้จะถูกข้าม โควตาฟรีของ Cloudflare เริ่มใหม่ตอนเที่ยงคืน UTC
  const today = () => new Date().toISOString().slice(0, 10);
  const readDry = () => { try { return JSON.parse(localStorage.getItem(DRY)) || {}; } catch { return {}; } };
  const isDry = (who) => readDry()[who] === today();
  const markDry = (who) => { try { localStorage.setItem(DRY, JSON.stringify({ ...readDry(), [who]: today() })); } catch { /* จำไม่ได้ก็แค่ลองใหม่ */ } };
  const EMPTY = /neurons|daily free allocation|quota/i;

  // ภาพที่เคยส่งเข้า Canva แล้วใช้รหัสเดิม ไม่ส่งซ้ำ
  const ASSETS = 'mcis_canva_assets_v1';
  const readAssets = () => { try { return JSON.parse(localStorage.getItem(ASSETS)) || {}; } catch { return {}; } };
  const saveAsset = (k, id) => { const all = readAssets(); if (id) all[k] = id; else delete all[k]; try { localStorage.setItem(ASSETS, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-60)))); } catch { /* จำไม่ได้ก็แค่ส่งใหม่ */ } };
  const keyOf = (src) => { let h = 5381; for (let i = 0; i < src.length; i++) h = (h * 33 ^ src.charCodeAt(i)) >>> 0; return `${src.length}-${h.toString(36)}`; };
  const known = (src) => (src && readAssets()[keyOf(src)]) || '';
  const nameTag = (title) => btoa(String.fromCharCode(...new TextEncoder().encode([...String(title || 'Mockup')].slice(0, 50).join(''))));
  async function upload(blob, name) {
    const { id } = await patient(() => call('asset', blob, { 'X-Title': nameTag(name) }));
    return (await finish('assetStatus', id)).asset;
  }
  const uploading = new Map();
  function assetOf(src, name) {
    if (known(src)) return Promise.resolve(known(src));
    if (!uploading.has(src)) uploading.set(src, (async () => { try { const id = await upload(await (await fetch(src)).blob(), name); saveAsset(keyOf(src), id); return id; } finally { uploading.delete(src); } })());
    return uploading.get(src);
  }
  // ให้ Canva แยกภาพโฆษณาเป็นชิ้น คืนลิงก์งานที่แก้ได้ ใช้เครดิต AI ของ Canva
  async function layers(blob, title) {
    const { id } = await patient(async () => call('layers', { id: await upload(blob, title), title }));
    return (await finish('layersStatus', id)).url;
  }

  async function byCanva({ prompt, ratio }) {
    try {
      const { id } = await patient(() => call('image', { prompt, aspect_ratio: ratio }));
      return await toData(await finish('imageStatus', id));
    } catch (e) { if (e.status === 402) markDry('canva'); throw e; }
  }
  async function bySite({ prompt, ratio, refs, best }) {
    const headers = { ...await login(), 'Content-Type': 'application/json' }, body = JSON.stringify({ prompt, aspect_ratio: ratio, refs, best });
    let r, d;
    for (const ms of [2500, 6000, 0]) {
      r = await fetch('/api/image', { method: 'POST', headers, body });
      d = await r.json().catch(() => ({}));
      if (r.ok) return d.image;
      if (EMPTY.test(d.error || '')) { markDry('site'); throw new Error('โควตาสร้างภาพฟรีของวันนี้หมดแล้ว เริ่มใหม่เวลา 07:00 น.'); }
      if (!ms || (r.status !== 429 && r.status !== 503)) break;
      await wait(ms);
    }
    throw fail(d, r.status);
  }
  // Canva วาดฉากได้สวยกว่าจึงใช้ก่อน งานที่ต้องยึดภาพอ้างอิงใช้ตัวของเว็บก่อน ตัวไหนใช้ไม่ได้ก็สลับไปอีกตัวเอง
  // needRefs = ขาดภาพอ้างอิงไม่ได้ เช่นต้องเห็นสินค้าจริง จึงไม่ส่งไป Canva
  async function picture({ prompt, ratio, refs = [], best = () => false, needRefs = false }) {
    await login();
    const site = () => bySite({ prompt, ratio, refs, best: best() });
    if (needRefs || !await ready()) return site();
    const art = () => byCanva({ prompt, ratio });
    let list = [['canva', art], ['site', site]];
    if (refs.length) list.reverse();
    const open = list.filter(([who]) => !isDry(who));
    let first;
    for (const [, make] of open.length ? open : list) { try { return await make(); } catch (e) { first ||= e; } }
    throw first;
  }

  // โฆษณาทั้งใบพร้อมตัวหนังสือไทย มีแค่ตัวสร้างภาพของ Canva ที่สะกดได้ จึงไม่สลับไปใช้ของเว็บ
  const canAd = async () => !isDry('canva') && ready();

  // แบ่งไฟล์เองเมื่อใหญ่เกินที่ส่งได้ คืนลิงก์งานใน Canva
  async function send(pages, title, pack) {
    const file = await pack(pages);
    if (file.size > LIMIT) {
      if (pages.length < 2) throw new Error('ไฟล์งานใหญ่เกินกว่าจะส่งเข้า Canva ใช้ปุ่ม PPTX แล้วอัปโหลดใน Canva แทน');
      const half = Math.ceil(pages.length / 2);
      return [...await send(pages.slice(0, half), title, pack), ...await send(pages.slice(half), title, pack)];
    }
    if (!(await check()).connected) throw new Error('ยังไม่ได้เชื่อม Canva');
    const { id } = await patient(() => call('import', file, { 'X-Title': nameTag(title) }));
    return [(await finish('importStatus', id)).url];
  }

  // แถวสถานะ ใช้ซ้ำได้หลายหน้า
  function mount(el, say) {
    const draw = () => {
      if (!state) { el.innerHTML = ''; return; }
      const link = 'https://www.canva.com/developers/apps';
      el.innerHTML = state.connected
        ? '<p class="panel-note">เชื่อม Canva แล้ว ภาพใหม่จะใช้ตัวสร้างภาพของ Canva และส่งงานเข้า Canva ได้ <button type="button" class="link-btn" data-canva-off>เลิกเชื่อม</button></p>'
        : state.configured
          ? '<div class="step-actions mk-left"><button type="button" class="btn-line" data-canva-on>เชื่อม Canva</button></div><p class="panel-note">เชื่อมครั้งเดียว แล้วเว็บจะให้ Canva สร้างภาพและส่งงานเข้าไปให้เอง</p>'
          : `<details><summary>เชื่อม Canva ให้เว็บสร้างภาพและส่งงานเข้าไปเอง (ตั้งครั้งเดียว)</summary><ol class="cv-steps"><li>เปิด <a href="${link}" target="_blank" rel="noopener">หน้าแอปของ Canva</a> สร้างแอป แล้วเปิดใช้ Canva REST APIs</li><li>เปิดสิทธิ์ <code>asset:write</code> และ <code>design:content:write</code></li><li>ใส่ Redirect URL นี้ <input class="field" readonly data-canva-url aria-label="Redirect URL"> <button type="button" class="link-btn" data-canva-copy>คัดลอก</button></li><li>นำ Client ID และ Client secret ไปใส่ใน Vercel ชื่อ <code>CANVA_CLIENT_ID</code> และ <code>CANVA_CLIENT_SECRET</code> แล้วกด Redeploy</li></ol></details>`;
      const url = el.querySelector('[data-canva-url]'); if (url) url.value = state.redirect || '';
    };
    el.onclick = async (e) => {
      try {
        if (e.target.closest('[data-canva-on]')) await connect();
        else if (e.target.closest('[data-canva-off]')) { await disconnect(); say('เลิกเชื่อม Canva แล้ว'); } else if (e.target.closest('[data-canva-copy]')) { await navigator.clipboard.writeText(state.redirect); e.target.textContent = 'คัดลอกแล้ว'; }
      } catch (err) { say(err.message); }
    };
    window.addEventListener('canvastate', draw);
    draw();
  }

  window.Canva = { STEP: 2000, check, ready, connect, picture, canAd, ad: byCanva, layers, assetOf, known, get dry() { return isDry('canva'); }, send, mount, get on() { return Boolean(state?.connected); } };
})();
