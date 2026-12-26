// Mockup: ตั้งค่า → สร้าง → ลากย้าย → export
(() => {
  const css = 'width:100%;box-sizing:border-box;padding:8px;border:1px solid #cbd5e1;border-radius:8px;font:inherit';
  const btn = 'padding:9px 14px;border:0;border-radius:8px;background:#7c3aed;color:#fff;cursor:pointer';
  const STYLES = { 'Minimal / Clean': ['#ffffff', '#111111', '#111111'], 'Luxury / Premium': ['#111111', '#c9a227', '#ffffff'], 'Bold / High-Contrast': ['#ed1f26', '#ffe600', '#ffffff'], 'Warm / Lifestyle': ['#f4e5d3', '#b5651d', '#4a2c14'], 'Playful / Trendy': ['#ffd6e8', '#7c3aed', '#1f1147'], 'Tech / Futuristic': ['#07122b', '#00e5ff', '#ffffff'], Custom: ['#ffffff', '#0f7c8c', '#111111'] };
  const RATIOS = { '1:1': 1080, '4:5': 1350, '9:16': 1920, '16:9': 608 };
  const LAYOUTS = ['Center Hero', 'Split Layout', 'Top Headline + Bottom CTA', 'Grid / Collage', 'Minimal Editorial'];
  const open = document.createElement('button');
  open.textContent = '🖼 Mockup';
  open.style.cssText = `${btn};position:fixed;left:190px;bottom:12px;z-index:9999`;
  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(900px,94vw);max-height:92vh;border:0;border-radius:14px;padding:20px;background:#fff;color:#0f172a';
  const input = (n, ph) => `<input data-f="${n}" placeholder="${ph}" style="${css}">`;
  const select = (n, list) => `<label>${n}<select data-f="${n}" style="${css}">${list.map((v) => `<option>${v}</option>`).join('')}</select></label>`;
  const file = (n, label, multi) => `<label>${label} <input type="file" accept="image/png,image/jpeg" data-file="${n}" ${multi ? 'multiple' : ''}></label>`;
  box.innerHTML = `<button data-close style="float:right;${btn}">ปิด</button><h2 style="margin-top:0">Mockup</h2><div style="display:grid;gap:8px">
    ${input('product', 'สินค้า')}${input('customer', 'กลุ่มลูกค้า')}${input('goal', 'วัตถุประสงค์')}${input('brand', 'ชื่อแบรนด์')}${input('price', 'ราคา (ถ้ามี)')}
    <textarea data-f="need" rows="3" placeholder="รายละเอียด / ความต้องการ" style="${css}"></textarea>
    ${select('concept', Object.keys(STYLES))}${select('layout', LAYOUTS)}${select('ratio', Object.keys(RATIOS))}
    <label>สี พื้นหลัง / เน้น / ตัวอักษร <input type="color" data-c="0"><input type="color" data-c="1"><input type="color" data-c="2"></label>
    ${file('product', 'รูปสินค้า', true)}${file('bg', 'ภาพพื้นหลัง')}${file('logo', 'โลโก้')}${file('ref', 'Reference ของคุณ (เลือกได้หลายรูป)', true)}
    ${input('url', 'วางลิงก์ Reference และแหล่งที่มา')}<div data-mine></div>${input('query', 'คำค้น Ref ภาษาอังกฤษ คั่นด้วย , เช่น gold bar, gold jewelry gift')}<button type="button" data-search style="${btn}">หา Reference จากเน็ต</button><div data-web></div><small>ติ๊กรูปที่ชอบ (ใช้ได้สูงสุด 4 รูป) แล้วกดสร้าง Mockup</small><details><summary>หา Reference</summary><div data-refs>สร้าง Mockup ก่อน แล้วลิงก์จะขึ้น</div></details>
    <label style="padding:8px;background:#f3e8ff;border-radius:8px"><input type="checkbox" data-ai> <b>AI</b> สร้างรูปพื้นหลังให้ (ถ้าไม่มีรูปสินค้า จะสร้างภาพสินค้าตัวอย่างด้วย)</label>
    <button data-make style="${btn}">สร้าง Mockup</button>
    ${input('edit', 'สั่งแก้ เช่น พาดหัวให้สั้นลง สีอุ่นขึ้น')}<button data-fix style="${btn}">ให้ AI แก้</button>
    <p role="status" data-status></p><canvas width="1080" height="1080" style="max-width:100%;max-height:70vh;margin:auto;border:1px solid #cbd5e1;touch-action:none"></canvas>
    <div><button data-pptx style="${btn}">PPTX</button> <button data-pdf style="${btn}">PDF</button></div></div>`;
  document.body.append(open, box);
  const $ = (q) => box.querySelector(q);
  const f = (n) => $(`[data-f="${n}"]`).value;
  const say = (t) => { $('[data-status]').textContent = t; };
  const canvas = $('canvas');
  const g = canvas.getContext('2d');
  const files = {};
  let colors = [...STYLES['Minimal / Clean']], items = [], drag;
  const syncColors = () => colors.forEach((c, i) => { $(`[data-c="${i}"]`).value = c; });
  syncColors();
  open.onclick = () => box.showModal();
  $('[data-close]').onclick = () => box.close();
  $('[data-f="concept"]').onchange = () => { colors = [...STYLES[f('concept')]]; syncColors(); draw(); };
  box.querySelectorAll('[data-c]').forEach((el) => { el.oninput = () => { colors[el.dataset.c] = el.value; draw(); }; });
  const read = (file) => new Promise((ok, fail) => {
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => ok(img); img.onerror = fail; img.src = r.result; };
    r.readAsDataURL(file);
  });
  box.querySelectorAll('[data-file]').forEach((el) => { el.onchange = async () => {
    try {
      files[el.dataset.file] = await Promise.all([...el.files].slice(0, 8).map(read));
      if (el.dataset.file === 'ref') $('[data-mine]').innerHTML = files.ref.map((im) => thumb(im.src, '', true)).join('');
    } catch { say('เปิดรูปไม่ได้'); }
  }; });

  let aiImage;
  const rgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;
  function decorate(W, H) {
    const hasPhoto = items.some((i) => i.fixed);
    const glow = g.createRadialGradient(W * 0.5, H * 0.55, 50, W * 0.5, H * 0.55, W * 0.75);
    glow.addColorStop(0, rgba(colors[1], hasPhoto ? 0 : 0.3));
    glow.addColorStop(1, rgba(colors[1], 0));
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
    // ไล่สีด้านบนและล่างให้ตัวหนังสืออ่านง่าย
    [[0, H * 0.42], [H, H * 0.66]].forEach(([from, to]) => {
      const fade = g.createLinearGradient(0, from, 0, to);
      fade.addColorStop(0, rgba(colors[0], 0.92));
      fade.addColorStop(1, rgba(colors[0], 0));
      g.fillStyle = fade;
      g.fillRect(0, Math.min(from, to), W, Math.abs(to - from));
    });
    g.strokeStyle = colors[1];
    g.lineWidth = 3;
    g.strokeRect(24, 24, W - 48, H - 48);
    g.lineWidth = 1;
    g.strokeRect(36, 36, W - 72, H - 72);
    g.fillStyle = colors[1];
    [[60, H - 60, 6], [W - 60, H - 60, 6], [W * 0.12, H * 0.34, 4], [W * 0.88, H * 0.62, 5]].forEach(([x, y, r]) => {
      g.beginPath();
      g.moveTo(x, y - r * 3); g.quadraticCurveTo(x, y, x + r * 3, y); g.quadraticCurveTo(x, y, x, y + r * 3);
      g.quadraticCurveTo(x, y, x - r * 3, y); g.quadraticCurveTo(x, y, x, y - r * 3);
      g.fill();
    });
  }

  const thumb = (src, link, checked) => `<label style="display:inline-block;margin:4px;text-align:center"><img src="${src}" ${link ? 'crossorigin="anonymous"' : ''} data-pic style="width:140px;height:140px;object-fit:cover;border-radius:8px;display:block"><input type="checkbox" data-use ${checked ? 'checked' : ''}> ใช้${link ? ` <a href="${link}" target="_blank" rel="noopener">ที่มา</a> <button type="button" data-url="${link}">คัดลอก</button>` : ''}</label>`;

  $('[data-search]').onclick = async () => {
    const area = $('[data-web]');
    if (!f('query').trim() && !f('product').trim()) return say('กรุณาใส่ชื่อสินค้าก่อน');
    area.textContent = 'กำลังค้น...';
    try {
      const session = (await window.sb.auth.getSession()).data.session;
      if (!f('query').trim()) {
        const words = await window.studioAI({ step: 'mockup', brand: f('brand') || f('product'), topic: `${f('product')} ${f('need')}` });
        $('[data-f="query"]').value = words.search_words || f('product');
      }
      const results = await Promise.all(f('query').split(',').map((w) => w.trim()).filter(Boolean).slice(0, 3).map(async (word) => {
        const r = await fetch(`/api/refs?q=${encodeURIComponent(word)}`, { headers: { Authorization: `Bearer ${session?.access_token}` } });
        const out = await r.json();
        if (!r.ok) throw new Error(out.error);
        return out.photos;
      }));
      // สลับผลของแต่ละคำค้น และตัดรูปซ้ำ
      const mixed = [];
      for (let n = 0; n < 18; n++) for (const list of results) if (list[n] && !mixed.some((p) => p.url === list[n].url)) mixed.push(list[n]);
      const d = { photos: mixed.slice(0, 18) };
      const cards = d.photos.map((p) => `<span style="display:inline-block">${thumb(p.src, p.url)}<small style="display:block">โดย ${String(p.by).replace(/[<>&"]/g, '')}</small></span>`);
      area.innerHTML = cards.length ? `<b>แนะนำ 3 รูปแรก</b><div>${cards.slice(0, 3).join('')}</div><details><summary>ดูเพิ่มเติม</summary>${cards.slice(3).join('')}</details><small>ภาพจาก <a href="https://unsplash.com/?utm_source=content_studio&utm_medium=referral" target="_blank" rel="noopener">Unsplash</a> และ <a href="https://pixabay.com" target="_blank" rel="noopener">Pixabay</a></small>` : 'ไม่พบภาพ ลองเปลี่ยนชื่อสินค้าเป็นภาษาอังกฤษ';
    } catch (e) { area.textContent = e.message; }
  };

  const selectedRefs = () => [...box.querySelectorAll('[data-use]:checked')].slice(0, 4).map((c) => {
    const im = c.closest('label').querySelector('[data-pic]');
    const k = Math.min(1, 512 / Math.max(im.naturalWidth, im.naturalHeight));
    const small = document.createElement('canvas');
    small.width = im.naturalWidth * k;
    small.height = im.naturalHeight * k;
    small.getContext('2d').drawImage(im, 0, 0, small.width, small.height);
    try { return small.toDataURL('image/jpeg', 0.8).split(',')[1]; } catch { return null; }
  }).filter(Boolean);

  function draw(onlyBack) {
    const W = canvas.width, H = canvas.height;
    g.shadowColor = 'transparent';
    g.fillStyle = colors[0];
    g.fillRect(0, 0, W, H);
    const back = items.filter((i) => i.fixed), front = items.filter((i) => !i.fixed);
    [...back, null, ...(onlyBack === true ? [] : front)].forEach((it) => {
      if (!it) return decorate(W, H);
      g.shadowColor = it.fixed ? 'transparent' : it.img ? 'rgba(0,0,0,.35)' : rgba(colors[0], 0.9);
      g.shadowBlur = it.img ? 30 : 12;
      g.shadowOffsetY = it.img ? 16 : 0;
      if (it.img) {
        const k = it.cover ? Math.max(it.w / it.img.width, it.h / it.img.height) : Math.min(it.w / it.img.width, it.h / it.img.height);
        const sw = Math.min(it.img.width, it.w / k), sh = Math.min(it.img.height, it.h / k);
        g.drawImage(it.img, (it.img.width - sw) / 2, (it.img.height - sh) / 2, sw, sh, it.x + (it.w - sw * k) / 2, it.y + (it.h - sh * k) / 2, sw * k, sh * k);
        return;
      }
      if (it.fill) {
        g.fillStyle = it.fill;
        g.beginPath();
        if (it.badge) {
          for (let n = 0; n < 40; n++) {
            const r = (it.w / 2) * (n % 2 ? 0.86 : 1), a = (n * Math.PI) / 20;
            g.lineTo(it.x + it.w / 2 + r * Math.cos(a), it.y + it.h / 2 + r * Math.sin(a));
          }
        } else if (g.roundRect) g.roundRect(it.x, it.y, it.w, it.h, it.h / 2);
        else g.rect(it.x, it.y, it.w, it.h);
        g.fill();
        g.shadowColor = 'transparent';
      }
      g.fillStyle = it.color;
      g.font = `${it.bold ? 700 : 400} ${it.size}px Prompt, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(it.text, it.x + it.w / 2, it.y + it.h / 2, it.fill ? it.w * 0.85 : it.w);
    });
  }

  function build(copy) {
    canvas.height = RATIOS[f('ratio')];
    const W = 1080, H = canvas.height, layout = f('layout');
    const split = layout === 'Split Layout', minimal = layout === 'Minimal Editorial';
    const text = (value, x, y, w, size, extra = {}) => value && items.push({ text: value, x, y, w, h: size * 1.6, size, color: colors[2], ...extra });
    items = [];
    const background = files.bg?.[0] || aiImage;
    if (background) items.push({ img: background, x: 0, y: 0, w: W, h: H, cover: true, fixed: true });
    const area = split ? [520, H * 0.15, 520, H * 0.7] : minimal ? [290, H * 0.35, 500, H * 0.35] : [140, H * 0.28, 800, H * 0.45];
    const pics = files.product || [];
    const cols = layout === 'Grid / Collage' && pics.length > 1 ? 2 : 1;
    const rows = Math.ceil(pics.length / cols);
    pics.forEach((img, i) => items.push({ img, x: area[0] + (i % cols) * area[2] / cols, y: area[1] + Math.floor(i / cols) * area[3] / rows, w: area[2] / cols, h: area[3] / rows }));
    const x = split ? 40 : 60, w = split ? 460 : 960, size = Math.min(72, H * 0.075);
    if (files.logo?.[0]) items.push({ img: files.logo[0], x: 40, y: 30, w: 160, h: H * 0.09 });
    text(f('brand'), 780, 30, 260, size * 0.45, { bold: true });
    text(copy.headline, x, H * (split ? 0.25 : 0.12), w, size, { bold: true });
    text(copy.sub, x, H * (split ? 0.42 : 0.21), w, size * 0.5);
    text(f('price'), x, H * 0.76, w, size * 0.8, { bold: true, color: colors[1] });
    const clean = (v) => (v && v !== '-' ? v.trim() : '');
    if (clean(copy.badge)) text(clean(copy.badge), W - 300, H * 0.29, 250, 44, { bold: true, fill: colors[1], color: colors[0], badge: true, h: 250 });
    String(copy.points || '').split('|').map(clean).filter(Boolean).slice(0, 3).forEach((point, i) => text(point, 50 + i * 335, H * 0.89, 310, 28, { bold: true, fill: colors[1], color: colors[0], h: 66 }));
    items.copy = copy;
    draw();
  }

  const askCopy = (button, edit) => async () => {
    if (!f('product').trim()) return say('กรุณาใส่ชื่อสินค้าก่อน');
    if (!window.studioAI) return say('ยังโหลดระบบ AI ไม่เสร็จ');
    button.disabled = true;
    say('กำลังสร้าง...');
    try {
      const d = await window.studioAI({ step: 'mockup', brand: f('brand') || f('product'), topic: `${f('product')} ${f('need')}`, audience: f('customer'), goal: f('goal'), concept: f('concept'), edit: edit ? f('edit') : '', current: JSON.stringify(items.copy || {}), refs: selectedRefs() });
      if (!f('query').trim()) $('[data-f="query"]').value = d.search_words || '';
      if (f('concept') !== 'Custom' || edit) { colors = [d.bg, d.accent, d.ink].map((c, i) => (/^#[0-9a-f]{6}$/i.test(c) ? c : colors[i])); syncColors(); }
      await document.fonts.load('700 40px Prompt').catch(() => {});
      aiImage = undefined;
      if ($('[data-ai]').checked && !files.bg?.[0]) {
        say('AI กำลังสร้างรูป...');
        const session = (await window.sb.auth.getSession()).data.session;
        const scene = files.product?.[0] ? `empty elegant backdrop with blank center for product placement, mood of: ${d.image_prompt}` : d.image_prompt;
        const r = await fetch('/api/image', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
          body: JSON.stringify({ prompt: `${scene}. ${f('concept')} style, professional advertising photography, soft studio lighting, no text, no logo` }) });
        const out = await r.json();
        if (r.ok) aiImage = await new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = out.image; });
        else alert(`สร้างรูปไม่สำเร็จ: ${out.error}`);
      }
      build(d);
      $('[data-refs]').innerHTML = window.refLinks((f('query') || f('product')).split(',')[0], f('product'));
      say('ลากข้อความหรือรูปเพื่อย้ายตำแหน่งได้');
    } catch (e) { say(e.message); }
    button.disabled = false;
  };
  window.openMockup = (c) => {
    const set = (n, v) => { $(`[data-f="${n}"]`).value = v && v !== '-' ? v : ''; };
    set('product', c.title);
    set('brand', c.project);
    set('goal', c.objective);
    set('need', c.need);
    set('customer', '');
    set('price', '');
    set('edit', '');
    items = [];
    set('query', '');
    $('[data-web]').innerHTML = '';
    $('[data-ai]').checked = true;
    box.showModal();
    $('[data-make]').click();
  };
  $('[data-make]').onclick = askCopy($('[data-make]'), false);
  $('[data-fix]').onclick = askCopy($('[data-fix]'), true);

  const point = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
  canvas.onpointerdown = (e) => {
    const [x, y] = point(e);
    const it = [...items].reverse().find((i) => !i.fixed && x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h);
    if (it) { drag = { it, dx: x - it.x, dy: y - it.y }; canvas.setPointerCapture(e.pointerId); }
  };
  canvas.onpointermove = (e) => { if (!drag) return; const [x, y] = point(e); drag.it.x = x - drag.dx; drag.it.y = y - drag.dy; draw(); };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };

  $('[data-pdf]').onclick = () => {
    const w = window.open('', '_blank');
    if (!w) return say('กรุณาอนุญาต pop-up');
    w.document.write(`<title>mockup</title><style>@page{margin:8mm}img{display:block;margin:auto;max-width:100%;max-height:96vh}</style><img src="${canvas.toDataURL('image/png')}">`);
    w.document.close();
    setTimeout(() => w.print(), 800);
  };
  $('[data-pptx]').onclick = async () => {
    try {
      if (!window.PptxGenJS) await new Promise((ok, fail) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
        s.onload = ok;
        s.onerror = () => fail(new Error('โหลดตัวสร้าง PPTX ไม่ได้'));
        document.head.appendChild(s);
      });
      const deck = new window.PptxGenJS();
      deck.defineLayout({ name: 'M', width: 10, height: canvas.height / 108 });
      deck.layout = 'M';
      const slide = deck.addSlide();
      slide.background = { color: colors[0].slice(1) };
      draw(true);
      slide.addImage({ data: canvas.toDataURL('image/png'), x: 0, y: 0, w: 10, h: canvas.height / 108 });
      draw();
      items.filter((i) => !i.fixed).forEach((it) => {
        const pos = { x: it.x / 108, y: it.y / 108, w: it.w / 108, h: it.h / 108 };
        if (it.img) {
          // วาดเฉพาะชิ้นนี้ลง canvas เพื่อรักษาสัดส่วนภาพ
          const c = document.createElement('canvas');
          c.width = it.w;
          c.height = it.h;
          const k = it.cover ? Math.max(it.w / it.img.width, it.h / it.img.height) : Math.min(it.w / it.img.width, it.h / it.img.height);
          c.getContext('2d').drawImage(it.img, (it.w - it.img.width * k) / 2, (it.h - it.img.height * k) / 2, it.img.width * k, it.img.height * k);
          slide.addImage({ data: c.toDataURL('image/png'), ...pos });
        } else slide.addText(it.text, { ...pos, fontFace: 'Prompt', fontSize: it.size * 2 / 3, bold: !!it.bold, color: it.color.slice(1), align: 'center', valign: 'middle', margin: 0, fit: 'shrink', ...(it.fill ? { shape: it.badge ? 'ellipse' : 'roundRect', fill: { color: it.fill.slice(1) } } : {}) });
      });
      await deck.writeFile({ fileName: 'mockup.pptx' });
    } catch (e) { say(e.message); }
  };
})();
