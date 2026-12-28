// เทมเพลตเปรียบเทียบ: วาดตัวหนังสือด้วยโค้ด สะกดตรงตามที่พิมพ์ ไม่เสียค่าสร้างภาพ
(() => {
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Kanit:wght@400;600;800&display=swap';
  document.head.appendChild(font);
  const css = 'width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--line-strong);border-radius:8px;font:inherit;background:#fff;color:var(--ink)';
  const btn = 'padding:9px 14px;border:1px solid var(--brand);border-radius:8px;background:var(--brand);color:#fff;cursor:pointer;font-weight:600';
  const ghost = 'padding:9px 14px;border:1px solid var(--line-strong);border-radius:8px;background:#fff;color:var(--brand);cursor:pointer;font-weight:600';
  const FIELDS = [['badge', 'ป้ายแดง', 'เทียบสเปก'], ['h1', 'พาดหัวบรรทัด 1', 'รั้วคอนกรีต'], ['h2', 'พาดหัวใหญ่', 'สวยเดี่ยว หรือ สวยคู่?'],
    ['nameL', 'ฝั่งซ้าย', 'รั้วเรียบ 1 ด้าน'], ['nameR', 'ฝั่งขวา', 'รั้วเรียบ 2 ด้าน'],
    ['rows', 'ตาราง (หัวข้อ | ซ้าย | ขวา) สูงสุด 4 แถว', 'จุดเด่น | ติดตั้งง่าย คุ้มค่า | สวยเรียบทั้ง 2 ด้าน\nการใช้งาน | เหมาะกับพื้นที่ที่ไม่ค่อยมีคนเห็น | เหมาะกับรั้วที่มองเห็นรอบด้าน'],
    ['priceL', 'ราคาซ้าย (ไม่บังคับ)', '1,850.-/เมตร'], ['priceR', 'ราคาขวา (ไม่บังคับ)', '2,100.-/เมตร'], ['note', 'หมายเหตุราคา', '*ราคานี้ยังไม่รวมคาน'],
    ['slogan', 'สโลแกน', 'สินค้ามาตรฐาน บริการพึงพอใจ'], ['phone', 'เบอร์โทร / ติดต่อ', 'โทร : 043-393-296'],
    ['brand', 'ชื่อแบรนด์ (โปรโมชัน)', ''], ['cta', 'ปุ่ม CTA (โปรโมชัน)', ''], ['terms', 'เงื่อนไขท้ายภาพ (โปรโมชัน)', '']];

  const box = document.createElement('div');
  const file = (k, l) => `<label class="tool-label">${l}<input type="file" accept="image/*" data-img="${k}" style="${css}"></label>`;
  box.innerHTML = `<div class="tpl-shell"><div class="card p-5" style="display:grid;gap:14px">
    <label class="tool-label">บรีฟ<textarea data-brief rows="3" placeholder="เล่าสินค้า ข้อเสนอ และสิ่งที่อยากเน้น" style="${css}"></textarea></label>
    <button data-ai style="${btn}">เขียนข้อความและสร้างภาพจากบรีฟ</button>
    <label class="tool-label">เลย์เอาต์<select data-t="layout" style="${css}"><option value="calendar">เลย์เอาต์ปฏิทินออมทอง 12 เดือน</option><option value="compare">เลย์เอาต์เปรียบเทียบ</option><option value="promo">เลย์เอาต์โปรโมชัน 3 ข้อ (ตาราง: หัวข้อ | รายละเอียด)</option></select></label>
    <div class="sb-grid"><label class="tool-label">การจัดวาง<select data-t="arrange" style="${css}"><option value="auto">จัดวางอัตโนมัติ (ดูจากเนื้อหา)</option><option value="hero">ตัวเลขเด่นเป็นพระเอก</option><option value="row">การ์ดเรียงแถว</option></select></label>
    <label class="tool-label">ธีม<select data-t="theme" style="${css}"><option value="concrete">ธีมคอนกรีต</option><option value="gold">ธีมทอง</option><option value="fresh">ธีมสดใส</option></select></label></div>
    <details open><summary>ข้อความบนภาพ</summary><div style="display:grid;gap:10px;padding-top:6px">
    ${FIELDS.map(([k, l]) => `<label class="tool-label">${l}<textarea data-t="${k}" rows="${k === 'rows' ? 4 : 1}" style="${css}"></textarea></label>`).join('')}</div></details>
    <details><summary>ใช้รูปของคุณเอง</summary><div style="display:grid;gap:10px;padding-top:6px">
    ${file('logo', 'โลโก้')}${file('left', 'รูปสินค้าซ้าย (PNG โปร่งใสสวยสุด)')}${file('right', 'รูปสินค้าขวา')}${file('bg', 'ภาพพื้นหลัง (ไม่มีตัวหนังสือ)')}</div></details>
    <details><summary>สั่ง AI วาดรูปใหม่</summary><div style="display:grid;gap:10px;padding-top:6px">
    ${[['bgPrompt', 'คำสั่งภาพพื้นหลัง'], ['leftPrompt', 'คำสั่งภาพสินค้าซ้าย / ภาพหลัก'], ['rightPrompt', 'คำสั่งภาพสินค้าขวา']].map(([k, l]) => `<label class="tool-label">${l}<textarea data-t="${k}" rows="2" style="${css}"></textarea></label>`).join('')}
    <label class="tool-label">ภาพอ้างอิงสไตล์หรือฉาก (สูงสุด 2)<input type="file" accept="image/*" multiple data-ref="style" style="${css}"></label>
    <label class="tool-label">ภาพอ้างอิงสินค้า (สูงสุด 2)<input type="file" accept="image/*" multiple data-ref="product" style="${css}"></label>
    <button data-art style="${ghost}">สร้างรูปใหม่จากคำสั่ง</button></div></details></div>
    <div class="tpl-preview"><canvas width="1080" height="1080"></canvas>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><button data-dl style="${btn}">ดาวน์โหลด PNG</button><button data-pptx style="${ghost}">ส่งไปแก้ใน Canva (.pptx แยกชั้น)</button><button data-shuffle style="${ghost}">สุ่มดีไซน์ใหม่</button><small data-design></small></div>
    <p data-say role="status" style="margin:8px 0 0;font-weight:600"></p><p data-analysis style="margin:4px 0;font-size:14px"></p></div></div>`;
  window.mountTool('template', box, () => redraw());
  const $ = (q) => box.querySelector(q);
  const cv = $('canvas'), g = cv.getContext('2d'), imgs = {};
  const t = (k) => $(`[data-t="${k}"]`).value.trim();
  FIELDS.forEach(([k, , v]) => { $(`[data-t="${k}"]`).value = v; });
  box.querySelector('[data-t="arrange"]').addEventListener('change', () => redraw());

  let layers = null; // ระหว่างส่งออก: ข้อความ/กล่อง/รูป จะเก็บแยกชั้นแทนการวาดรวม
  const tints = new WeakMap();
  const grad = (y, h, a, b) => { const x = g.createLinearGradient(0, y, 0, y + h); x.addColorStop(0, a); x.addColorStop(1, b); tints.set(x, a.length < 8 && b.length < 8 ? b : a); return x; };
  const record = (type, x, y, w, h, extra) => {
    const m = g.getTransform(), cx = x + w / 2, cy = y + h / 2;
    layers.push({ type, w, h, x: m.a * cx + m.c * cy + m.e - w / 2, y: m.b * cx + m.d * cy + m.f - h / 2, rotate: (Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI) + 360) % 360, ...extra });
  };
  const panel = (x, y, w, h, r, fill, shadow = 12) => {
    if (layers) return record('box', x, y, w, h, { fill: tints.get(fill) || fill, r: Array.isArray(r) ? r[0] : r });
    g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = shadow; g.shadowOffsetY = shadow / 3;
    g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore();
  };
  const setFont = (s, weight = 800) => { g.font = `${weight} ${s}px Kanit, sans-serif`; };
  // ตัวหนังสือ: ย่อให้พอดีความกว้าง + ขอบ + เงา
  const text = (str, x, y, max, size, fill, { weight = 800, stroke, line = 10, depth, grain } = {}) => {
    if (!str) return;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    setFont(size, weight);
    const w = g.measureText(str).width;
    if (w > max) setFont(size * max / w, weight);
    if (layers) {
      const tw = g.measureText(str).width * 1.14 + 12, px = Math.min(size, size * max / w);
      record('text', x - tw / 2, y - px * 0.75, tw, px * 1.5, { str, px, color: tints.get(fill) || fill, bold: weight >= 600, outline: stroke, line });
      return g.restore();
    }
    if (depth) { g.lineWidth = line; g.strokeStyle = depth; for (let d = 12; d > 0; d -= 2) g.strokeText(str, x, y + d); }
    if (stroke) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 6; g.strokeStyle = stroke; g.lineWidth = line; g.strokeText(str, x, y); g.shadowColor = 'transparent'; }
    g.fillStyle = fill; g.fillText(str, x, y);
    if (grain) { g.fillStyle = speckle(); g.fillText(str, x, y); }
    g.restore();
  };
  let dots;
  const speckle = () => {
    if (dots) return dots;
    const c = document.createElement('canvas'); c.width = c.height = 120;
    const x = c.getContext('2d');
    for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.3)'; x.fillRect(Math.random() * 120, Math.random() * 120, 2, 2); }
    dots = g.createPattern(c, 'repeat'); return dots;
  };
  const THEMES = {
    concrete: { L: ['#12a150', '#046a32'], R: ['#1d47a8', '#08205c'], h1: '#10233f', h1s: '#fff', h2: ['#c9ced6', '#5d6673'], h2s: '#fff', depth: '#1f2937', grain: true, sky: ['#4ba9e8', '#eaf7ff'] },
    gold: { L: ['#14624c', '#062b21'], R: ['#8a6414', '#4a3305'], h1: '#fff', h1s: '#06261d', h2: ['#fff6c2', '#c8901a'], h2s: '#5a3d00', depth: '#2b1d00', sky: ['#7a1420', '#1a0509'] },
    fresh: { L: ['#12a150', '#046a32'], R: ['#1d47a8', '#08205c'], h1: '#10233f', h1s: '#fff', h2: ['#23c467', '#03602c'], h2s: '#fff', depth: '#023d1c', sky: ['#4ba9e8', '#eaf7ff'] }
  };
  const sparkle = (x, y, r) => {
    g.save(); g.fillStyle = '#fff'; g.shadowColor = '#ffe27a'; g.shadowBlur = 18; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? r / 5 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
    g.fill(); g.restore();
  };
  // ตัดบรรทัดตามคำภาษาไทย สูงสุด 2 บรรทัด
  const para = (str, x, y, max, size, fill) => {
    setFont(size, 600);
    let lines = [str];
    if (g.measureText(str).width > max) {
      const words = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(str)].map((s) => s.segment);
      let best = Infinity;
      for (let i = 1; i < words.length; i++) {
        const pair = [words.slice(0, i).join('').trim(), words.slice(i).join('').trim()];
        const widest = Math.max(...pair.map((p) => g.measureText(p).width));
        if (widest < best) { best = widest; lines = pair; }
      }
    }
    lines.forEach((l, i) => text(l, x, y + (i - (lines.length - 1) / 2) * size * 1.18, max, size, fill, { weight: 600 }));
  };
  const fit = (im, x, y, w, h, cover) => {
    const k = (cover ? Math.max : Math.min)(w / im.width, h / im.height);
    if (layers && !cover) return record('image', x + (w - im.width * k) / 2, y + (h - im.height * k), im.width * k, im.height * k, { im });
    g.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / (cover ? 2 : 1), im.width * k, im.height * k);
  };

  const GOLD = ['#fff4bd', '#c58a16'];
  const poly = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
  const goldImg = new Image(); goldImg.src = '/gold_bars.png';
  const ribbon = (p, w) => {
    g.save(); g.strokeStyle = grad(p[1], p[7] - p[1] || 200, ...GOLD); g.lineWidth = w; g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 16;
    g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(...p.slice(2)); g.stroke(); g.restore();
  };
  function scene() {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const a = 0.25 + i * 0.19; poly([[0, 0], [Math.cos(a) * 900, Math.sin(a) * 900], [Math.cos(a + 0.06) * 900, Math.sin(a + 0.06) * 900]], 'rgba(255,200,90,.055)'); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,214,120,${0.12 + (i % 5) * 0.09})`; g.beginPath(); g.arc((i * 373) % 1080, (i * 211) % 760, 1.5 + (i % 4), 0, 7); g.fill(); }
    g.restore();
    if (imgs.bg) return;
    for (let x = 0; x < 1080; x += 135) {
      const c = g.createLinearGradient(x, 0, x + 135, 0);
      c.addColorStop(0, 'rgba(0,0,0,.38)'); c.addColorStop(0.5, 'rgba(255,120,100,.09)'); c.addColorStop(1, 'rgba(0,0,0,.38)');
      g.fillStyle = c; g.fillRect(x, 0, 135, 860);
    }
    const v = g.createRadialGradient(540, 560, 200, 540, 560, 760);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = v; g.fillRect(0, 0, 1080, 1080);
    ribbon([1100, 20, 900, 90, 1110, 260, 990, 420], 26); ribbon([-20, 640, 130, 720, -40, 860, 90, 980], 22); ribbon([1090, 760, 940, 820, 1100, 900, 940, 1070], 30);
    poly([[120, 860], [240, 790], [840, 790], [960, 860]], grad(790, 70, '#4a4440', '#17130f'));
    poly([[120, 860], [960, 860], [960, 1080], [120, 1080]], grad(860, 220, '#221c18', '#050403'));
    g.strokeStyle = 'rgba(225,190,120,.28)'; g.lineWidth = 1.5;
    [[170, 865], [360, 930], [620, 880], [800, 960]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40, y + 30, x + 20, y + 90, x + 130, y + 120); g.stroke(); });
    ribbon([130, 861, 400, 861, 700, 861, 950, 861], 4);
  }
  const glass = (x, y, w, h, title, desc) => {
    panel(x, y, w, h, 20, grad(y, h, 'rgba(140,28,38,.93)', 'rgba(55,6,14,.93)'), 26);
    g.save(); g.strokeStyle = grad(y, h, ...GOLD); g.lineWidth = 3; g.shadowColor = '#f5c85a'; g.shadowBlur = 16; g.beginPath(); g.roundRect(x, y, w, h, 20); g.stroke(); g.restore();
    const cx = x + w / 2, m = desc.match(/\d+(\.\d+)?\s*%/);
    text(title, cx, y + 34, w - 24, 34, grad(y + 16, 36, ...GOLD));
    g.fillStyle = grad(y, h, ...GOLD); g.fillRect(x + 40, y + 60, w - 80, 2);
    if (!m) return para(desc, cx, y + 60 + (h - 60) / 2, w - 30, 30, '#fff');
    text(desc.replace(m[0], '').trim(), cx, y + 88, w - 30, 28, '#fff', { weight: 600 });
    text(m[0], cx, y + h - 55, w - 30, 92, grad(y + h - 100, 90, ...GOLD), { stroke: '#4a2c00', line: 8, depth: '#1d1000' });
  };
  const PCT = /\d+(\.\d+)?\s*%/;
  const burst = (x, y) => {
    g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); poly([[0, 0], [520, -28], [520, 28]], 'rgba(255,190,70,.05)'); }
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 420); r.addColorStop(0, 'rgba(255,200,80,.5)'); r.addColorStop(1, 'rgba(255,200,80,0)');
    g.fillStyle = r; g.fillRect(-420, -420, 840, 840); g.restore();
  };
  const hero = (x, y, w, h) => {
    if (imgs.left) return fit(imgs.left, x, y, w, h);
    if (t('theme') !== 'gold' || !goldImg.complete || !goldImg.width) return;
    g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 30; g.shadowOffsetY = 18; fit(goldImg, x, y, w, h); g.restore();
  };
  const frame = (x, y, w, h) => {
    panel(x, y, w, h, 24, grad(y, h, 'rgba(150,30,40,.96)', 'rgba(50,4,12,.96)'), 30);
    g.save(); g.strokeStyle = grad(y, h, ...GOLD); g.lineWidth = 4; g.shadowColor = '#f5c85a'; g.shadowBlur = 20; g.beginPath(); g.roundRect(x, y, w, h, 24); g.stroke(); g.restore();
  };
  const chip = (str, x, y, w) => { panel(x - w / 2, y - 27, w, 54, 27, grad(y - 27, 54, ...GOLD), 10); text(str, x, y + 2, w - 26, 34, '#3d2400'); };
  function heroLayout(rows, at) {
    const [title, desc] = rows[at], m = desc.match(PCT), others = rows.filter((_, i) => i !== at).slice(0, 2);
    burst(540, 780);
    hero(185, 678, 710, 232);
    const w = others.length ? 500 : 620, x = others.length ? 35 : 230, cx = x + w / 2;
    frame(x, 368, w, 300); chip(title, cx, 368, 230);
    text(desc.replace(m[0], '').trim(), cx, 432, w - 40, 46, '#fff', { weight: 600 });
    text(m[0], cx, 562, w - 40, 200, grad(465, 190, ...GOLD), { stroke: '#4a2c00', line: 14, depth: '#1d1000' });
    others.forEach(([head = '', body = ''], i) => {
      const y = 368 + i * 166;
      frame(560, y, 485, 134); chip(head, 802, y, 190);
      para(body, 802, y + 82, 435, 34, '#fff');
    });
    sparkle(x + w - 40, 500, 30); sparkle(x + 40, 630, 18);
  }
  function tail() {
    if (t('cta')) { panel(322, 912, 436, 84, 42, '#fff4bd', 22); panel(328, 918, 424, 72, 36, grad(918, 72, ...GOLD), 0); text(t('cta'), 540, 956, 380, 42, '#3d2400'); }
    text(t('terms'), 540, 1045, 1000, 22, '#f3e3c3', { weight: 400 });
    if (imgs.logo || t('brand')) {
      poly([[0, 0], [265, 0], [210, 105], [0, 105]], '#0b0807'); ribbon([265, 0, 247, 35, 228, 70, 210, 105], 5); ribbon([0, 105, 70, 105, 140, 105, 210, 105], 5);
      if (imgs.logo) fit(imgs.logo, 22, 14, 180, 76); else text(t('brand'), 108, 52, 180, 60, grad(20, 60, ...GOLD), { weight: 600 });
    }
  }
  function promoLayout(rows, variant) {
    const at = rows.findIndex((r) => PCT.test(r[1] || '')), mode = t('arrange') === 'auto' ? variant : t('arrange');
    if (at >= 0 && mode !== 'row') heroLayout(rows.map((r) => [r[0] || '', r[1] || '']), at);
    else {
      burst(540, 760);
      hero(130, 600, 820, 300);
      const list = rows.slice(0, 3), x0 = 540 - (list.length * 345 - 15) / 2;
      list.forEach((r, i) => glass(x0 + i * 345, i === 1 ? 385 : 360, 330, 215, r[0] || '', r[1] || ''));
    }
    [[240, 760, 22], [870, 800, 28], [720, 700, 14]].forEach((p) => sparkle(...p));
    tail();
  }

  // AI บางครั้งส่งตารางมาเป็นบรรทัดเดียว จึงแบ่งตามจำนวนคอลัมน์ให้
  const table = (cols) => {
    const lines = t('rows').split('\n').filter(Boolean).map((r) => r.split('|').map((x) => x.trim()));
    if (lines.length !== 1 || lines[0].length <= cols) return lines;
    return Array.from({ length: Math.ceil(lines[0].length / cols) }, (_, i) => lines[0].slice(i * cols, (i + 1) * cols));
  };
  const monthly = () => {
    const m = `${$('[data-brief]').value} ${t('rows')}`.match(/(?:เดือนละ\s*([\d,]+))|(?:([\d,]+)\s*บาท\s*(?:ต่อ|\/)\s*เดือน)/);
    return m ? Number((m[1] || m[2]).replace(/,/g, '')) : 0;
  };
  function calendar() {
    const pay = monthly(), baht = (n) => n.toLocaleString('en-US');
    ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'].forEach((name, i) => {
      const x = 30 + (i % 4) * 257, y = 345 + Math.floor(i / 4) * 160, last = i === 11;
      panel(x, y, 249, 150, 18, grad(y, 150, ...GOLD), 14);
      panel(x + 4, y + 46, 241, 100, 14, last ? grad(y + 46, 100, '#d4222d', '#8c0a14') : '#fffdf5', 0);
      text(name, x + 124, y + 25, 220, 30, '#3d2400');
      text(pay ? baht(pay * (i + 1)) : '-', x + 124, y + 90, 225, 54, last ? '#fff' : '#7a1420');
      text('บาทสะสม', x + 124, y + 128, 220, 20, last ? '#fff' : '#6b5b45', { weight: 400 });
    });
    panel(30, 835, 1020, 140, 24, grad(835, 140, '#14624c', '#062b21'), 24);
    if (goldImg.complete && goldImg.width) fit(goldImg, 45, 842, 330, 126);
    text(pay ? `ออมเดือนละ ${baht(pay)} บาท` : 'ใส่ยอด "เดือนละ … บาท" ในบรีฟ', 705, 872, 620, 34, '#fff');
    if (pay) text(`ครบปีสะสม ${baht(pay * 12)} บาท`, 705, 932, 640, 64, grad(900, 64, ...GOLD), { stroke: '#2b1d00', line: 8 });
    if (t('cta')) { panel(340, 988, 400, 62, 31, grad(988, 62, ...GOLD), 12); text(t('cta'), 540, 1021, 360, 32, '#3d2400'); }
    text(t('terms'), 540, 1064, 1000, 18, '#f3e3c3', { weight: 400 });
    brandTab();
    [[95, 215, 26], [985, 300, 20], [350, 850, 14]].forEach((p) => sparkle(...p));
  }
  function brandTab() {
    if (!imgs.logo && !t('brand')) return;
    poly([[0, 0], [215, 0], [172, 88], [0, 88]], '#0b0807'); ribbon([215, 0, 200, 30, 186, 58, 172, 88], 5);
    if (imgs.logo) fit(imgs.logo, 16, 10, 150, 68); else text(t('brand'), 88, 44, 150, 50, grad(18, 52, ...GOLD), { weight: 600 });
  }

  // ===== คลังดีไซน์: โครงภาพ x ชุดสี x ฉากหลัง x สไตล์พาดหัว =====
  const pal = (sky, L, R, h1, h1s, h2, h2s, depth) => ({ sky, L, R, h1, h1s, h2, h2s, depth });
  const PALETTES = {
    gold: [THEMES.gold,
      pal(['#0f5a45', '#02140f'], ['#1b7a5c', '#063526'], ['#9a7420', '#4a3305'], '#fff', '#06261d', ['#fff6c2', '#c8901a'], '#3d2a00', '#1d1200'),
      pal(['#173a7a', '#050d24'], ['#2a55b0', '#0b1c4a'], ['#a5761a', '#4d3304'], '#fff', '#0a1533', ['#fff6c2', '#d29a20'], '#0a1533', '#030714'),
      pal(['#2a2a2e', '#050506'], ['#3a3a40', '#141416'], ['#a87d1c', '#503806'], '#fff', '#000', ['#fff6c2', '#c8901a'], '#2b1d00', '#000'),
      pal(['#4b1d6b', '#14051f'], ['#6d2f97', '#2c0c45'], ['#a5761a', '#4d3304'], '#fff', '#1c0830', ['#fff6c2', '#e0a82e'], '#2c0c45', '#10031c'),
      pal(['#fff8e6', '#e9cf8e'], ['#8a1c28', '#4a0710'], ['#14624c', '#062b21'], '#3b1d00', '#fff', ['#a81b2a', '#5d0712'], '#fff', '#c9a45a')],
    other: [THEMES.concrete, THEMES.fresh,
      pal(['#ffb347', '#fff1dc'], ['#e8590c', '#9c3400'], ['#1d3557', '#0b1730'], '#1d3557', '#fff', ['#ff6b1a', '#b63c00'], '#fff', '#5c2000'),
      pal(['#ffd6e7', '#fff7fa'], ['#d6336c', '#8a1442'], ['#5f3dc4', '#301a75'], '#3b0a2a', '#fff', ['#e64980', '#8a1442'], '#fff', '#5c0a2c'),
      pal(['#0b1026', '#1b2a5c'], ['#0ca678', '#055c42'], ['#7048e8', '#38208a'], '#fff', '#0b1026', ['#66f2ff', '#1c9ed8'], '#04122b', '#000')]
  };
  const LAYOUTS = { compare: ['slash', 'table', 'cascade', 'columns', 'stack'], promo: ['poster', 'hero', 'row', 'list', 'circles'], calendar: ['grid'] };
  const SCENES = ['bright modern jewellery boutique interior, soft bokeh', 'white marble table by a sunny window, soft shadows', 'city skyline at golden hour, blurred', 'cozy home living room, warm morning light', 'abstract flowing silk in deep colours', 'minimal studio podium with geometric arches', 'night sky with soft light trails'];
  const design = { layout: 0, palette: 0, bg: 2, head: 1 };
  const rand = (n) => Math.floor(Math.random() * n);
  let ownBg = false;
  function shuffle() {
    const pick = (k, n) => { design[k] = n > 1 ? (design[k] + 1 + rand(n - 1)) % n : 0; };
    pick('layout', 20); pick('palette', t('theme') === 'gold' ? 6 : 5); pick('bg', 7); pick('head', 3);
    if (!ownBg) delete imgs.bg;
    const count = (LAYOUTS[t('layout')] || ['x']).length;
    $('[data-design]').textContent = `แบบ: โครง ${design.layout % count + 1}/${count} · สี ${design.palette + 1} · ฉาก ${design.bg + 1} · พาดหัว ${design.head + 1}`;
  }
  const circle = (x, y, r, fill) => { if (layers && r > 40 && typeof fill !== 'string') return record('oval', x - r, y - r, r * 2, r * 2, { fill: tints.get(fill) }); g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  function backdrop(th) {
    g.fillStyle = grad(0, 1000, ...th.sky); g.fillRect(0, 0, 1080, 1080);
    g.save();
    const soft = 'rgba(255,255,255,.09)';
    if (design.bg === 1) scene();
    if (design.bg === 2) { g.translate(540, 560); for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); poly([[0, 0], [1000, -80], [1000, 80]], soft); } }
    if (design.bg === 3) for (let i = -1080; i < 1080; i += 150) poly([[i, 1080], [i + 70, 1080], [i + 1150, 0], [i + 1080, 0]], soft);
    if (design.bg === 4) [[60, 330, 260], [1040, 200, 200], [980, 880, 320], [120, 1000, 180], [560, 540, 420]].forEach((c) => circle(...c, soft));
    if (design.bg === 5) for (let i = 0; i < 4; i++) { g.fillStyle = soft; g.beginPath(); g.moveTo(0, 620 + i * 110); g.bezierCurveTo(300, 480 + i * 110, 700, 800 + i * 110, 1080, 560 + i * 110); g.lineTo(1080, 1080); g.lineTo(0, 1080); g.fill(); }
    if (design.bg === 6 || design.bg === 0) for (let i = 0; i < 90; i++) circle((i * 397) % 1080, (i * 233) % 1080, 3 + (i % 7) * 4, `rgba(255,235,180,${0.05 + (i % 4) * 0.04})`);
    g.restore();
  }
  function headline(th) {
    const badge = t('badge');
    if (design.head === 1) { // แถบเอียง
      if (badge) { panel(340, 30, 400, 66, 33, grad(30, 66, '#f0323a', '#b30d17')); text(badge, 540, 65, 360, 38, '#fff'); }
      text(t('h1'), 540, 150, 940, 58, th.h1, { stroke: th.h1s, line: 10 });
      poly([[0, 232], [1080, 196], [1080, 318], [0, 354]], grad(196, 160, ...th.L));
      g.save(); g.translate(540, 275); g.rotate(-0.033); text(t('h2'), 0, 0, 960, 104, grad(-50, 100, '#fff', '#ffe9a8'), { stroke: 'rgba(0,0,0,.45)', line: 10 }); g.restore();
    } else if (design.head === 2) { // แผ่นป้าย
      panel(55, 62, 970, 268, 36, 'rgba(255,255,255,.96)', 30);
      if (badge) { panel(330, 28, 420, 70, 35, grad(28, 70, ...th.L)); text(badge, 540, 65, 380, 38, '#fff'); }
      text(t('h1'), 540, 150, 880, 56, '#172033');
      text(t('h2'), 540, 256, 910, 108, grad(200, 110, ...th.L), { depth: 'rgba(0,0,0,.18)', line: 4 });
    } else {
      if (badge) { panel(330, 28, 420, 82, 22, '#fff'); panel(337, 34, 406, 70, 17, grad(34, 70, '#f0323a', '#b30d17'), 0); text(badge, 540, 72, 370, 46, '#fff'); }
      text(t('h1'), 540, 158, 900, 62, th.h1, { stroke: th.h1s, line: 12 });
      text(t('h2'), 540, 274, 990, 116, grad(217, 115, ...th.h2), { stroke: th.h2s, line: 18, depth: th.depth });
    }
  }
  const box2 = (x, y, w, h, c, r = 24) => panel(x, y, w, h, r, grad(y, h, ...c), 16);
  function compareColumns(rows, th) {
    [[30, 'nameL', 'left', 1, th.L, '✕'], [550, 'nameR', 'right', 2, th.R, '✓']].forEach(([x, name, img, col, color, mark]) => {
      box2(x, 420, 500, 565, color, 32);
      if (imgs[img]) fit(imgs[img], x + 140, 345, 220, 150);
      panel(x + 30, 500, 440, 76, 38, '#fff'); text(t(name), x + 250, 540, 400, 40, color[1]);
      const h = 390 / Math.max(1, rows.length);
      rows.forEach((r, i) => { const y = 590 + i * h + h / 2; circle(x + 52, y, 24, '#fff'); text(mark, x + 52, y + 2, 40, 28, mark === '✓' ? '#0a8f4a' : '#c4121b'); para(r[col] || '', x + 280, y, 370, 28, '#fff'); });
    });
    panel(480, 660, 120, 120, 60, grad(660, 120, '#ff5a60', '#8f0610'), 24); text('VS', 540, 723, 90, 60, '#fff');
  }
  function compareStack(rows, th) {
    box2(30, 355, 500, 70, th.L); box2(550, 355, 500, 70, th.R);
    text(t('nameL'), 280, 392, 460, 38, '#fff'); text(t('nameR'), 800, 392, 460, 38, '#fff');
    const h = 560 / Math.max(1, rows.length);
    rows.forEach(([label = '', a = '', b = ''], i) => {
      const y = 440 + i * h;
      panel(30, y + 8, 1020, h - 16, 24, 'rgba(255,255,255,.95)');
      panel(330, y + 8, 420, 44, 22, grad(y, 44, '#fff4bd', '#d9a52b'), 0); text(label, 540, y + 31, 390, 27, '#3d2400');
      para(a, 280, y + h / 2 + 22, 450, 30, th.L[1]); para(b, 800, y + h / 2 + 22, 450, 30, th.R[1]);
      g.fillStyle = '#cbd5e1'; g.fillRect(539, y + 62, 2, h - 80);
    });
  }
  function promoList(rows, th) {
    burst(250, 650); hero(20, 420, 440, 450);
    rows.slice(0, 3).forEach(([a = '', b = ''], i) => {
      const y = 372 + i * 176, x = 470 + (i === 1 ? 40 : 0);
      box2(x, y, 545, 158, th.L, 79); circle(x + 80, y + 79, 58, grad(y + 20, 116, '#fff4bd', '#c58a16'));
      text(String(i + 1), x + 80, y + 83, 70, 62, '#3d2400');
      text(a, x + 340, y + 45, 370, 34, '#ffe9a8'); para(b, x + 340, y + 105, 370, 30, '#fff');
    });
  }
  function promoCircles(rows, th) {
    burst(540, 560); hero(290, 360, 500, 300);
    rows.slice(0, 3).forEach(([a = '', b = ''], i) => {
      const x = 190 + i * 350, y = i === 1 ? 790 : 750;
      circle(x, y, 170, '#fff4bd'); circle(x, y, 160, grad(y - 160, 320, ...th.L));
      text(a, x, y - 82, 240, 34, '#ffe9a8');
      const m = b.match(PCT);
      if (m) { para(b.replace(m[0], '').trim(), x, y - 30, 270, 26, '#fff'); text(m[0], x, y + 55, 280, 96, grad(y, 100, ...GOLD), { stroke: '#3d2400', line: 8 }); }
      else para(b, x, y + 25, 270, 30, '#fff');
    });
  }

  const tilt = (x, y, deg, fn) => { g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180); fn(); g.restore(); };
  const seal = (x, y, r, top, big) => {
    poly(Array.from({ length: 36 }, (_, i) => { const a = i * Math.PI / 18, k = i % 2 ? r * 0.84 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }), grad(y - r, r * 2, '#fff4bd', '#d9a012'));
    circle(x, y, r * 0.72, grad(y - r, r * 2, '#f0323a', '#90070f'));
    tilt(x, y, -10, () => { text(top, 0, -r * 0.24, r * 1.2, r * 0.26, '#fff'); text(big, 0, r * 0.2, r * 1.3, r * 0.56, '#fff4bd'); });
  };
  const sticker = (x, y, w, h, deg, head, body, color) => tilt(x, y, deg, () => {
    panel(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14, 30, '#ffffff', 28); panel(-w / 2, -h / 2, w, h, 24, grad(-h / 2, h, ...color), 0);
    panel(-w * 0.32, -h / 2 - 28, w * 0.64, 54, 27, grad(-h / 2 - 28, 54, '#fff4bd', '#d9a012'), 8); text(head, 0, -h / 2, w * 0.58, 32, '#3d2400');
    para(body, 0, 14, w - 34, 34, '#fff');
  });
  // โปรโมชันแบบโปสเตอร์: สินค้าใหญ่ การ์ดเอียงล้อมรอบ และตราดาว
  function posterPromo(rows, th) {
    burst(540, 700); hero(100, 520, 880, 380);
    const at = rows.findIndex((r) => PCT.test(r[1] || ''));
    if (at >= 0) { const m = rows[at][1].match(PCT); seal(225, 510, 170, rows[at][1].replace(m[0], '').trim(), m[0]); }
    const spots = at >= 0 ? [[800, 430, 6], [835, 640, -5]] : [[245, 450, -7], [835, 480, 6], [805, 815, -5]];
    rows.filter((_, i) => i !== at).slice(0, spots.length).forEach(([a = '', b = ''], i) => sticker(spots[i][0], spots[i][1], 380, 150, spots[i][2], a, b, i % 2 ? th.R : th.L));
    [[420, 420, 22], [930, 830, 30], [110, 790, 20]].forEach((p) => sparkle(...p));
  }
  // เปรียบเทียบแบบผ่าทแยง
  function slash(rows, th) {
    poly([[0, 380], [610, 345], [470, 1000], [0, 1000]], grad(345, 650, ...th.L));
    poly([[630, 345], [1080, 320], [1080, 1000], [490, 1000]], grad(320, 680, ...th.R));
    if (imgs.left) fit(imgs.left, 30, 350, 300, 160); if (imgs.right) fit(imgs.right, 750, 340, 300, 160);
    tilt(275, 545, -4, () => { panel(-230, -42, 460, 84, 14, '#fff'); text(t('nameL'), 0, 3, 420, 44, th.L[1]); });
    tilt(810, 515, -4, () => { panel(-230, -42, 460, 84, 14, '#fff'); text(t('nameR'), 0, 3, 420, 44, th.R[1]); });
    const h = 330 / Math.max(1, rows.length);
    rows.forEach(([, a = '', b = ''], i) => { const y = 640 + i * h; para(a, 245 - i * 12, y + h / 2, 400, 32, '#fff'); para(b, 830 - i * 12, y + h / 2, 400, 32, '#fff'); });
    seal(548, 650, 105, '', 'VS');
  }
  // เปรียบเทียบแบบการ์ดสลับฟันปลา
  function cascade(rows, th) {
    tilt(285, 385, -3, () => { panel(-245, -38, 490, 76, 38, grad(-38, 76, ...th.L)); text(t('nameL'), 0, 3, 450, 38, '#fff'); });
    tilt(795, 385, 3, () => { panel(-245, -38, 490, 76, 38, grad(-38, 76, ...th.R)); text(t('nameR'), 0, 3, 450, 38, '#fff'); });
    const h = 540 / Math.max(1, rows.length);
    rows.forEach(([label = '', a = '', b = ''], i) => {
      const y = 450 + i * h + h / 2;
      [[275 + (i % 2) * 20, -2.5, a, th.L], [805 - (i % 2) * 20, 2.5, b, th.R]].forEach(([x, deg, body, c]) => tilt(x, y, deg, () => { panel(-245, -h / 2 + 14, 490, h - 24, 26, grad(-h / 2, h, ...c), 20); para(body, 0, 10, 420, 32, '#fff'); }));
      panel(425, y - h / 2 - 2, 230, 48, 24, '#fff'); text(label, 540, y - h / 2 + 24, 205, 28, '#b30d17');
    });
  }

  function draw() {
    const list = PALETTES[t('theme') === 'gold' ? 'gold' : 'other'], th = list[design.palette % list.length], green = th.L, blue = th.R;
    const promo = t('layout') === 'promo', cal = t('layout') === 'calendar';
    const variants = LAYOUTS[t('layout')] || LAYOUTS.compare, variant = variants[design.layout % variants.length];
    g.clearRect(0, 0, 1080, 1080);
    if (imgs.bg) { fit(imgs.bg, 0, 0, 1080, 1080, true); } else backdrop(th);
    headline(th);
    if (imgs.logo && !promo && !cal) { panel(930, -20, 122, 148, 20, '#fff'); fit(imgs.logo, 941, 12, 100, 100); }
    if (cal) { calendar(); return; }
    const rows = table(promo ? 2 : 3).slice(0, 4);
    if (!promo && variant !== 'table') {
      ({ slash, cascade, columns: compareColumns, stack: compareStack })[variant](rows, th);
      if (t('slogan') || t('phone')) { text(`${t('slogan')}  ${t('phone')}`, 540, 1045, 1000, 28, th.h1, { stroke: th.h1s, line: 6 }); } else brandTab();
      return;
    }
    if (promo && variant === 'poster' && t('arrange') === 'auto') { posterPromo(rows, th); tail(); return; }
    if (promo && variant === 'list') { promoList(rows, th); tail(); return; }
    if (promo && variant === 'circles') { promoCircles(rows, th); tail(); return; }
    if (promo) { promoLayout(rows, variant); return; }
    if (imgs.left) fit(imgs.left, 40, 335, 420, 260);
    if (imgs.right) fit(imgs.right, 620, 335, 420, 260);
    const glow = g.createRadialGradient(540, 500, 0, 540, 500, 150);
    glow.addColorStop(0, 'rgba(255,255,255,.95)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(390, 350, 300, 300);
    g.save(); g.translate(540, 500); g.transform(1, 0, -0.15, 1, 0, 0);
    text('VS', 0, 0, 220, 150, grad(-70, 140, '#ff5a60', '#8f0610'), { stroke: '#fff', line: 16 }); g.restore();

    panel(30, 605, 500, 76, [30, 30, 0, 0], grad(605, 76, ...green)); panel(550, 605, 500, 76, [30, 30, 0, 0], grad(605, 76, ...blue));
    text(t('nameL'), 280, 645, 460, 44, '#fff'); text(t('nameR'), 800, 645, 460, 44, '#fff');

    const price = t('priceL') || t('priceR'), end = price ? 872 : 996, h = (end - 686) / Math.max(1, rows.length);
    rows.forEach(([label = '', a = '', b = ''], i) => {
      const y = 686 + i * h, mid = y + h / 2, size = h < 70 ? 21 : 26;
      panel(30, y, 500, h - 5, 6, grad(y, h, ...green), 6); panel(550, y, 500, h - 5, 6, grad(y, h, ...blue), 6);
      para(a, 225, mid, 355, size, '#fff'); para(b, 855, mid, 355, size, '#fff');
      panel(427, mid - 25, 226, 50, 25, grad(mid - 25, 50, '#ffffff', '#dfe5ee'));
      text(label, 540, mid, 200, 30, '#c4121b');
    });
    if (price) {
      panel(30, 876, 1020, 124, 16, 'rgba(255,255,255,.96)');
      [['priceL', 280], ['priceR', 800]].forEach(([k, x]) => {
        text(t(k), x, 928, 470, 70, grad(895, 70, '#f0323a', '#a70912'), { stroke: '#fff' });
        if (t(k)) text(t('note'), x, 980, 440, 20, '#334155', { weight: 400 });
      });
    }
    if (!t('slogan') && !t('phone')) { brandTab(); return; }
    g.fillStyle = grad(1006, 74, ...green); g.fillRect(0, 1006, 640, 74);
    g.fillStyle = grad(1006, 74, ...blue); g.beginPath(); g.moveTo(660, 1006); g.lineTo(1080, 1006); g.lineTo(1080, 1080); g.lineTo(625, 1080); g.fill();
    text(t('slogan'), 318, 1043, 580, 30, '#fff', { weight: 400 }); text(t('phone'), 860, 1043, 390, 36, '#fff');
  }
  const redraw = () => Promise.all([400, 600, 800].map((w) => document.fonts.load(`${w} 40px Kanit`, 'กขABC'))).then(() => goldImg.decode()).catch(() => {}).then(draw);
  box.querySelectorAll('[data-t]').forEach((el) => { el.oninput = redraw; });
  box.querySelectorAll('[data-img]').forEach((el) => {
    el.onchange = () => {
      if (!el.files[0]) return;
      const url = URL.createObjectURL(el.files[0]), im = new Image();
      im.onload = () => { imgs[el.dataset.img] = im; URL.revokeObjectURL(url); redraw(); };
      im.src = url;
    };
  });
  const refs = { style: [], product: [] };
  box.querySelectorAll('[data-ref]').forEach((el) => {
    el.onchange = async () => {
      try {
        refs[el.dataset.ref] = await Promise.all([...el.files].slice(0, 2).map(async (file) => {
          const url = URL.createObjectURL(file), im = new Image(); im.src = url; await im.decode(); URL.revokeObjectURL(url);
          const k = Math.min(1, 511 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          return c.toDataURL('image/jpeg', 0.85).split(',')[1];
        }));
        $('[data-say]').textContent = 'รับภาพเรฟแล้ว กด "สร้างรูปใหม่จากคำสั่ง" หรือปุ่มสร้างทั้งหมด';
      } catch { $('[data-say]').textContent = 'เปิดภาพเรฟไม่ได้'; }
    };
  });
  function cutWhite(im) {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width, H = c.height, seen = new Uint8Array(W * H), todo = [];
    for (let i = 0; i < W; i++) todo.push(i, (H - 1) * W + i);
    for (let j = 0; j < H; j++) todo.push(j * W, j * W + W - 1);
    while (todo.length) {
      const n = todo.pop();
      if (n < 0 || n >= W * H || seen[n]) continue;
      seen[n] = 1;
      if (Math.min(p[n * 4], p[n * 4 + 1], p[n * 4 + 2]) < 232) continue;
      p[n * 4 + 3] = 0;
      if (n % W) todo.push(n - 1);
      if (n % W < W - 1) todo.push(n + 1);
      todo.push(n - W, n + W);
    }
    x.putImageData(d, 0, 0); return c;
  }
  async function art() {
    const say = (m) => { $('[data-say]').textContent = m; };
    const session = window.sb && (await window.sb.auth.getSession()).data.session;
    if (!session) return say('กรุณาเข้าสู่ระบบก่อน');
    // โปรทองมีฉากและทองแท่งในระบบแล้ว ไม่ต้องเสียโควตา
    const builtIn = t('layout') === 'calendar' || (t('layout') === 'promo' && t('theme') === 'gold');
    // มีเรฟ = สร้างภาพนั้นใหม่ แม้เลย์เอาต์จะมีภาพในระบบอยู่แล้ว
    const want = (k, p) => {
      if (k === 'bg') return refs.style.length > 0 || (design.bg === 0 && !ownBg);
      if (t('layout') === 'calendar' || (k === 'right' && t('layout') === 'promo')) return false;
      return refs.product.length > 0 || (!builtIn && t(p));
    };
    if (design.bg === 0 && !$('[data-t="bgPrompt"]').value) $('[data-t="bgPrompt"]').value = 'advertising backdrop';
    const jobs = [['bg', 'bgPrompt'], ['left', 'leftPrompt'], ['right', 'rightPrompt']].filter(([k, p]) => want(k, p));
    let n = 0;
    for (const [k, p] of jobs) {
      say(`กำลังสร้างรูป ${++n}/${jobs.length}...`);
      const extra = k === 'bg' ? 'photorealistic advertising background, calm empty space' : 'photorealistic product shot, isolated on pure white background, whole object visible, no shadow';
      const use = k === 'bg' ? refs.style : refs.product;
      const base = k === 'bg' && !refs.style.length ? SCENES[rand(SCENES.length)] : t(p) || (k === 'bg' ? 'advertising backdrop' : 'the product');
      const guide = !use.length ? '' : k === 'bg'
        ? ' Match the colours, lighting and mood of the reference images. Do not copy their words, logos or people.'
        : ' Show the same product as in the reference images, same shape, material and colour.';
      const r = await fetch('/api/image', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ provider: 'cloudflare', prompt: `${base}, ${extra}, no text, no letters, no logo.${guide}`, refs: use }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return say(`ข้อความเสร็จแล้ว แต่สร้างรูปไม่สำเร็จ: ${d.error || r.status}`);
      const im = new Image(); im.src = d.image; await im.decode();
      imgs[k] = k === 'bg' ? im : cutWhite(im);
      await redraw();
    }
    say('สร้างรูปเสร็จ ตรวจข้อความและข้อเท็จจริงก่อนใช้');
  }
  $('[data-art]').onclick = () => art().catch((e) => { $('[data-say]').textContent = e.message; });
  const seen = [];
  $('[data-ai]').onclick = async (e) => {
    const say = (m) => { $('[data-say]').textContent = m; };
    const brief = $('[data-brief]').value.trim();
    if (!brief || !window.studioAI) return say('กรุณาใส่บรีฟก่อน');
    e.target.disabled = true; say('กำลังเขียนข้อความ...');
    try {
      const session = (await window.sb.auth.getSession()).data.session;
      const r = await fetch('/api/storyboard', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ step: 'compare', brand: '-', topic: `${brief}\n\nมุมเล่าเรื่องรอบนี้: ${['ตั้งคำถามกระตุกความคิด', 'เปิดด้วยปัญหาที่ลูกค้าเจอจริง', 'ชูตัวเลขหรือผลลัพธ์จากโจทย์', 'เล่าแบบก่อนและหลัง', 'แก้ความเข้าใจผิด', 'ชวนลงมือทำแบบเป็นกันเอง', 'เปรียบเปรยให้เห็นภาพ'][rand(7)]}\nห้ามใช้พาดหัวซ้ำกับ: ${seen.slice(-6).join(' / ') || '-'}` }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      const out = JSON.parse(d.text.replace(/^```(json)?|```$/g, '').trim());
      [...FIELDS.map(([k]) => k).filter((k) => !['slogan', 'phone'].includes(k)), 'bgPrompt', 'leftPrompt', 'rightPrompt'].forEach((k) => { $(`[data-t="${k}"]`).value = Array.isArray(out[k]) ? out[k].join('\n') : out[k] || ''; });
      ['layout', 'theme'].forEach((k) => { const el = $(`[data-t="${k}"]`); if ([...el.options].some((o) => o.value === out[k])) el.value = out[k]; });
      // แผนออมรายเดือนใช้ปฏิทินเสมอ
      if (/ออม/.test(brief) && monthly()) { $('[data-t="layout"]').value = 'calendar'; $('[data-t="theme"]').value = 'gold'; }
      seen.push(out.h2 || '');
      $('[data-analysis]').textContent = out.analysis ? `วิเคราะห์: ${out.analysis}` : '';
      shuffle(); ownBg = false;
      delete imgs.bg; delete imgs.left; delete imgs.right; await redraw(); await art();
    } catch (err) { say(err.message); }
    e.target.disabled = false;
  };
  // เรียกจากรายการที่ import: ใช้ข้อมูลเดิมทั้งหมด ไม่ต้องพิมพ์ซ้ำ
  window.autoTemplate = async (c) => {
    const brand = c.brand || String(c.project || '').split(/[_\s(.-]/)[0];
    FIELDS.forEach(([k]) => { $(`[data-t="${k}"]`).value = ''; });
    delete imgs.bg; delete imgs.left; delete imgs.right;
    $('[data-t="brand"]').value = brand;
    $('[data-t="h2"]').value = c.title || '';
    $('[data-brief]').value = `แบรนด์ที่แสดงบนภาพ: ${brand}\nหัวข้อ: ${c.title}\nเป้าหมาย: ${c.objective || '-'}\nรายละเอียด: ${c.need || '-'}`;
    window.goTo('template');
    await redraw();
    await $('[data-ai]').onclick({ target: $('[data-ai]') });
  };
  $('[data-t="layout"]').addEventListener('change', () => redraw());
  $('[data-t="theme"]').addEventListener('change', () => redraw());
  $('[data-shuffle]').onclick = () => { shuffle(); redraw(); };
  $('[data-img="bg"]').addEventListener('change', () => { ownBg = true; });
  const paint = (v) => {
    const m = String(v).match(/rgba?\(([^)]+)\)/);
    if (m) { const [r, gg, b, a = 1] = m[1].split(',').map(Number); return { color: [r, gg, b].map((n) => n.toString(16).padStart(2, '0')).join(''), transparency: Math.round((1 - a) * 100) }; }
    const h = String(v).replace('#', '');
    return { color: h.length === 3 ? [...h].map((c) => c + c).join('') : h.slice(0, 6) };
  };
  const dataURL = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png'); };
  $('[data-pptx]').onclick = async () => {
    try {
      if (!window.PptxGenJS) throw new Error('ยังโหลดตัวสร้างไฟล์ไม่เสร็จ');
      await redraw();
      layers = []; let back, list;
      try { draw(); back = cv.toDataURL('image/png'); list = layers; } finally { layers = null; draw(); }
      const pptx = new window.PptxGenJS(), U = 96;
      pptx.defineLayout({ name: 'SQ', width: 1080 / U, height: 1080 / U }); pptx.layout = 'SQ';
      const page = pptx.addSlide();
      page.addImage({ data: back, x: 0, y: 0, w: 1080 / U, h: 1080 / U });
      list.forEach((o) => {
        const at = { x: o.x / U, y: o.y / U, w: o.w / U, h: o.h / U, rotate: o.rotate };
        if (o.type === 'image') page.addImage({ ...at, data: dataURL(o.im) });
        else if (o.type === 'text') page.addText(o.str, { ...at, fontFace: 'Kanit', fontSize: o.px * 0.75, bold: o.bold, color: paint(o.color).color, align: 'center', valign: 'middle', margin: 0, wrap: false,
          ...(o.outline ? { outline: { color: paint(o.outline).color, size: o.line / 4 } } : {}) });
        else page.addShape(o.type === 'oval' ? 'ellipse' : 'roundRect', { ...at, fill: paint(o.fill), line: { type: 'none' }, ...(o.type === 'box' ? { rectRadius: Math.min(o.r, o.h / 2) / U } : {}) });
      });
      await pptx.writeFile({ fileName: 'canva-layers.pptx' });
      $('[data-say]').textContent = 'ได้ไฟล์แล้ว ใน Canva กด สร้างดีไซน์/อัปโหลด แล้วเลือกไฟล์ .pptx นี้';
    } catch (e) { $('[data-say]').textContent = e.message; }
  };
  $('[data-dl]').onclick = () => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'compare.png'; a.click(); };
  // เริ่มจากชื่อและโลโก้ของแบรนด์ที่เลือกอยู่
  const useBrand = () => {
    const b = window.Brands.active();
    delete imgs.logo;
    $('[data-t="brand"]').value = b.name;
    if (b.logo) { const im = new Image(); im.onload = () => { imgs.logo = im; }; im.src = b.logo; }
  };
  useBrand();
  window.addEventListener('brandsaved', useBrand);
})();
