// โหมดอัตโนมัติ: แนบ layout + สินค้า + โลโก้ + บรีฟ แล้วกดปุ่มเดียว
(() => {
  const KEY = 'auto_brand_v1';
  const inp = 'width:100%;box-sizing:border-box;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font:inherit';
  const btn = 'padding:11px 16px;border:0;border-radius:8px;background:#0f7c8c;color:#fff;font-weight:700;cursor:pointer';
  const zone = (k, label, many) => `<label data-zone="${k}" style="display:block;border:2px dashed #94a3b8;border-radius:10px;padding:10px;cursor:pointer">
    <b>${label}</b><input type="file" accept="image/*" ${many ? 'multiple' : ''} data-in="${k}" style="display:block"><span data-pre="${k}"></span></label>`;

  const open = document.createElement('button');
  open.textContent = '⚡ สร้างอัตโนมัติ';
  open.style.cssText = `${btn};position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:9999;background:#dc2626`;
  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(760px,94vw);max-height:92vh;border:0;border-radius:14px;padding:18px;overflow:auto;background:#fff;color:#0f172a';
  box.innerHTML = `<button data-close style="float:right;${btn}">ปิด</button><h2 style="margin-top:0">⚡ สร้างภาพอัตโนมัติ</h2>
    <div style="display:grid;gap:8px">
      ${zone('layout', '1) Layout ตัวอย่าง (ลากวาง / เลือกไฟล์ / Ctrl+V)')}
      ${zone('product', '2) รูปสินค้าจริง (ไม่บังคับ สูงสุด 3)', true)}
      ${zone('logo', '3) โลโก้ (จำไว้ให้ครั้งต่อไป)')}
      <textarea data-f="brief" rows="4" placeholder="บรีฟ เช่น เทียบแผ่นพื้นสำเร็จรูปกับเทพื้น เน้นเร็วกว่า ราคา 83.-/เมตร" style="${inp}"></textarea>
      <input data-f="brand" placeholder="ชื่อแบรนด์" style="${inp}">
      <input data-f="footer" placeholder="ข้อความท้ายภาพ เช่น สโลแกน และเบอร์โทร" style="${inp}">
      <select data-f="ratio" style="${inp}"><option>1:1</option><option>4:5</option><option>9:16</option></select>
      <select data-f="corner" style="${inp}"><option value="tr">โลโก้มุมขวาบน</option><option value="tl">โลโก้มุมซ้ายบน</option></select>
      <button data-go style="${btn}">สร้างเลย</button>
    </div>
    <p role="status" data-say></p>
    <div data-out hidden>
      <canvas data-cv style="width:100%;border-radius:10px"></canvas>
      <button data-dl style="${btn}">ดาวน์โหลด PNG</button>
      <p><b>ข้อความบนภาพ</b> (บรรทัดละ 1 ข้อความ ตรวจตัวสะกดและตัวเลขก่อนใช้)</p>
      <textarea data-f="texts" rows="8" style="${inp}"></textarea>
      <button data-again style="${btn}">สร้างใหม่จากข้อความนี้</button>
      <input data-f="edit" placeholder="หรือสั่งแก้ภาพนี้ เช่น ขยายพาดหัว" style="${inp};margin-top:8px">
      <button data-edit style="${btn}">แก้ภาพ</button>
    </div>`;
  document.body.append(open, box);

  const $ = (q) => box.querySelector(q);
  const f = (k) => $(`[data-f="${k}"]`);
  const say = (t) => { $('[data-say]').textContent = t; };
  const files = { layout: [], product: [], logo: [] };
  let art = '', last = '', busy = false;

  const load = (src) => new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => fail(new Error('เปิดรูปไม่ได้')); im.src = src; });
  // ย่อรูปก่อนส่ง เพื่อไม่ให้เกินขนาด request ของ Vercel
  const shrink = async (src, max = 1280, type = 'image/jpeg') => {
    const im = await load(src), k = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const g = c.getContext('2d');
    if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL(type, 0.85);
  };
  const read = (file) => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(file); });

  const preview = (k) => {
    $(`[data-pre="${k}"]`).innerHTML = files[k].map((s, i) => `<span style="display:inline-block;margin:4px"><img src="${s}" style="height:90px;border-radius:6px;display:block"><button type="button" data-rm="${k}:${i}">ลบ</button></span>`).join('');
  };
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ brand: f('brand').value, footer: f('footer').value, corner: f('corner').value, logo: files.logo[0] || '' })); } catch { say('บันทึกข้อมูลแบรนด์ไม่ได้ (พื้นที่เต็ม)'); }
  };
  async function add(k, list) {
    try {
      const max = k === 'product' ? 3 : 1;
      const got = await Promise.all([...list].filter((x) => x.type.startsWith('image/')).slice(0, max)
        .map(async (x) => shrink(await read(x), k === 'logo' ? 500 : 1280, k === 'logo' ? 'image/png' : 'image/jpeg')));
      if (got.length) { files[k] = got; preview(k); if (k === 'logo') save(); }
    } catch (e) { say(e.message || 'เปิดรูปไม่ได้'); }
  }

  box.querySelectorAll('[data-in]').forEach((el) => { el.onchange = () => { add(el.dataset.in, el.files); }; });
  box.querySelectorAll('[data-zone]').forEach((z) => {
    z.ondragover = (e) => e.preventDefault();
    z.ondrop = (e) => { e.preventDefault(); add(z.dataset.zone, e.dataTransfer.files); };
  });
  box.addEventListener('paste', (e) => { if (e.clipboardData.files.length) add('layout', e.clipboardData.files); });
  box.addEventListener('click', (e) => {
    const rm = e.target.dataset?.rm;
    if (!rm) return;
    e.preventDefault();
    const [k, i] = rm.split(':');
    files[k].splice(Number(i), 1); $(`[data-in="${k}"]`).value = ''; preview(k); if (k === 'logo') save();
  });

  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    ['brand', 'footer', 'corner'].forEach((k) => { if (s[k]) f(k).value = s[k]; });
    if (s.logo) { files.logo = [s.logo]; preview('logo'); }
  } catch { /* เริ่มค่าว่าง */ }

  async function api(url, body) {
    const session = window.sb && (await window.sb.auth.getSession()).data.session;
    if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `ผิดพลาด (${r.status})`);
    return d;
  }
  const b64 = (s) => s.split(',')[1];

  async function paint(src) {
    const im = await load(src), c = $('[data-cv]'), g = c.getContext('2d');
    c.width = im.width; c.height = im.height;
    g.drawImage(im, 0, 0);
    if (files.logo[0]) {
      const lg = await load(files.logo[0]), k = Math.min(c.width * 0.14 / lg.width, c.height * 0.12 / lg.height);
      const m = c.width * 0.025;
      g.drawImage(lg, f('corner').value === 'tl' ? m : c.width - m - lg.width * k, m, lg.width * k, lg.height * k);
    }
    $('[data-out]').hidden = false;
  }

  async function render() {
    const hasLayout = Boolean(files.layout[0]);
    const prompt = `Design a finished Thai social media advertisement.
${hasLayout ? 'IMAGE 1 is the LAYOUT REFERENCE. Follow its grid, block positions, size hierarchy, headline style, panel shapes and visual energy closely. Do NOT copy its words, numbers, prices, phone number, logo or brand.' : 'Use a clear layout with a large headline.'}
${files.product.length ? `The ${hasLayout ? 'other images are' : 'images are'} the REAL PRODUCT: keep its shape, material and colour accurate.` : ''}
Leave the ${f('corner').value === 'tl' ? 'top-left' : 'top-right'} corner empty for a logo. Do not draw any logo.
Art direction: ${art}
Render ONLY these Thai texts, spelled exactly, each once:
${f('texts').value}`;
    const d = await api('/api/image', { prompt, aspect_ratio: f('ratio').value, refs: [...files.layout, ...files.product].map(b64) });
    last = d.image; await paint(last);
  }

  async function run(job) {
    if (busy) return;
    busy = true; box.querySelectorAll('[data-go],[data-again],[data-edit]').forEach((b) => { b.disabled = true; });
    try { await job(); say('เสร็จแล้ว ตรวจตัวสะกดบนภาพก่อนใช้'); } catch (e) { say(e.message); }
    busy = false; box.querySelectorAll('[data-go],[data-again],[data-edit]').forEach((b) => { b.disabled = false; });
  }

  $('[data-go]').onclick = () => run(async () => {
    if (!f('brief').value.trim()) throw new Error('กรุณาใส่บรีฟ');
    save();
    say('1/2 อ่าน layout และเขียนข้อความ...');
    const d = await api('/api/storyboard', { step: 'auto_layout', brand: f('brand').value || '-', topic: f('brief').value, footer: f('footer').value, refs: files.layout.map(b64) });
    const out = JSON.parse(d.text);
    art = out.art || '';
    f('texts').value = [...(out.texts || []), f('footer').value].filter(Boolean).join('\n');
    say('2/2 กำลังสร้างภาพ...');
    await render();
  });
  $('[data-again]').onclick = () => run(async () => { say('กำลังสร้างภาพ...'); await render(); });
  $('[data-edit]').onclick = () => run(async () => {
    if (!last || !f('edit').value.trim()) throw new Error('กรุณาพิมพ์คำสั่งแก้');
    say('กำลังแก้ภาพ...');
    const d = await api('/api/image', { prompt: `Edit this advertisement: ${f('edit').value}. Keep everything else and all Thai spelling unchanged.`, aspect_ratio: f('ratio').value, refs: [b64(await shrink(last))] });
    last = d.image; await paint(last);
  });
  $('[data-dl]').onclick = () => { const a = document.createElement('a'); a.href = $('[data-cv]').toDataURL('image/png'); a.download = 'ad.png'; a.click(); };
  open.onclick = () => box.showModal();
  $('[data-close]').onclick = () => box.close();
})();
