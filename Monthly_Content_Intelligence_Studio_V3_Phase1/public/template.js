// เทมเพลตเปรียบเทียบ: วาดตัวหนังสือด้วยโค้ด สะกดตรงตามที่พิมพ์ ไม่เสียค่าสร้างภาพ
(() => {
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Kanit:wght@400;600;800&display=swap';
  document.head.appendChild(font);
  const css = 'width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:7px;font:inherit';
  const btn = 'padding:10px 14px;border:0;border-radius:8px;background:#0f7c8c;color:#fff;font-weight:700;cursor:pointer';
  const FIELDS = [['badge', 'ป้ายแดง', 'เทียบสเปก'], ['h1', 'พาดหัวบรรทัด 1', 'รั้วคอนกรีต'], ['h2', 'พาดหัวใหญ่', 'สวยเดี่ยว หรือ สวยคู่?'],
    ['nameL', 'ฝั่งซ้าย', 'รั้วเรียบ 1 ด้าน'], ['nameR', 'ฝั่งขวา', 'รั้วเรียบ 2 ด้าน'],
    ['rows', 'ตาราง (หัวข้อ | ซ้าย | ขวา) สูงสุด 4 แถว', 'จุดเด่น | ติดตั้งง่าย คุ้มค่า | สวยเรียบทั้ง 2 ด้าน\nการใช้งาน | เหมาะกับพื้นที่ที่ไม่ค่อยมีคนเห็น | เหมาะกับรั้วที่มองเห็นรอบด้าน'],
    ['priceL', 'ราคาซ้าย (ไม่บังคับ)', '1,850.-/เมตร'], ['priceR', 'ราคาขวา (ไม่บังคับ)', '2,100.-/เมตร'], ['note', 'หมายเหตุราคา', '*ราคานี้ยังไม่รวมคาน'],
    ['slogan', 'สโลแกน', 'สินค้ามาตรฐาน บริการพึงพอใจ'], ['phone', 'เบอร์โทร / ติดต่อ', 'โทร : 043-393-296'],
    ['brand', 'ชื่อแบรนด์ (โปรโมชัน)', ''], ['cta', 'ปุ่ม CTA (โปรโมชัน)', ''], ['terms', 'เงื่อนไขท้ายภาพ (โปรโมชัน)', '']];

  const open = document.createElement('button');
  open.textContent = '🆚 เทมเพลตเปรียบเทียบ';
  open.style.cssText = `${btn};position:fixed;right:12px;bottom:12px;z-index:9999;background:#15803d`;
  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(1100px,96vw);max-height:94vh;border:0;border-radius:14px;padding:16px;overflow:auto;background:#fff;color:#0f172a';
  const file = (k, l) => `<label>${l}<input type="file" accept="image/*" data-img="${k}" style="${css}"></label>`;
  box.innerHTML = `<button data-close style="float:right;${btn}">ปิด</button><h2 style="margin-top:0">เทมเพลตเปรียบเทียบ 1080×1080</h2>
    <div style="display:flex;flex-wrap:wrap;gap:14px"><div style="flex:1 1 300px;display:grid;gap:6px;font-size:13px">
    <textarea data-brief rows="2" placeholder="บรีฟ (ให้ AI ช่วยเติมข้อความ)" style="${css}"></textarea><button data-ai style="${btn};background:#dc2626">⚡ อ่านบรีฟ แล้วสร้างทั้งหมด</button>
    <select data-t="layout" style="${css}"><option value="calendar">เลย์เอาต์ปฏิทินออมทอง 12 เดือน</option><option value="compare">เลย์เอาต์เปรียบเทียบ</option><option value="promo">เลย์เอาต์โปรโมชัน 3 ข้อ (ตาราง: หัวข้อ | รายละเอียด)</option></select>
    <select data-t="arrange" style="${css}"><option value="auto">จัดวางอัตโนมัติ (ดูจากเนื้อหา)</option><option value="hero">ตัวเลขเด่นเป็นพระเอก</option><option value="row">การ์ดเรียงแถว</option></select>
    <select data-t="theme" style="${css}"><option value="concrete">ธีมคอนกรีต</option><option value="gold">ธีมทอง</option><option value="fresh">ธีมสดใส</option></select>
    ${[['bgPrompt', 'คำสั่งภาพพื้นหลัง'], ['leftPrompt', 'คำสั่งภาพสินค้าซ้าย / ภาพหลัก'], ['rightPrompt', 'คำสั่งภาพสินค้าขวา']].map(([k, l]) => `<label>${l}<textarea data-t="${k}" rows="1" style="${css}"></textarea></label>`).join('')}
    <button data-art style="${btn}">สร้างรูปใหม่จากคำสั่ง</button>
    ${FIELDS.map(([k, l]) => `<label>${l}<textarea data-t="${k}" rows="${k === 'rows' ? 4 : 1}" style="${css}"></textarea></label>`).join('')}
    <label>ภาพเรฟสไตล์/ฉาก (ให้ AI ดูสี แสง บรรยากาศ สูงสุด 2)<input type="file" accept="image/*" multiple data-ref="style" style="${css}"></label>
    <label>ภาพเรฟสินค้า (ให้ AI วาดสินค้าตามนี้ สูงสุด 2)<input type="file" accept="image/*" multiple data-ref="product" style="${css}"></label>
    ${file('bg', 'ภาพพื้นหลัง (ไม่มีตัวหนังสือ)')}${file('left', 'รูปสินค้าซ้าย (PNG โปร่งใสสวยสุด)')}${file('right', 'รูปสินค้าขวา')}${file('logo', 'โลโก้')}
    <span data-say></span></div>
    <div style="flex:2 1 420px"><canvas width="1080" height="1080" style="width:100%;border-radius:10px"></canvas><button data-dl style="${btn}">ดาวน์โหลด PNG</button></div></div>`;
  document.body.append(open, box);
  const $ = (q) => box.querySelector(q);
  const cv = $('canvas'), g = cv.getContext('2d'), imgs = {};
  const t = (k) => $(`[data-t="${k}"]`).value.trim();
  FIELDS.forEach(([k, , v]) => { $(`[data-t="${k}"]`).value = v; });
  box.querySelector('[data-t="arrange"]').addEventListener('change', () => redraw());

  const grad = (y, h, a, b) => { const x = g.createLinearGradient(0, y, 0, y + h); x.addColorStop(0, a); x.addColorStop(1, b); return x; };
  const panel = (x, y, w, h, r, fill, shadow = 12) => {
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
  function promoLayout(rows) {
    const at = rows.findIndex((r) => PCT.test(r[1] || '')), mode = t('arrange');
    if (at >= 0 && mode !== 'row') heroLayout(rows.map((r) => [r[0] || '', r[1] || '']), at);
    else {
      burst(540, 760);
      hero(130, 600, 820, 300);
      const list = rows.slice(0, 3), x0 = 540 - (list.length * 345 - 15) / 2;
      list.forEach((r, i) => glass(x0 + i * 345, i === 1 ? 385 : 360, 330, 215, r[0] || '', r[1] || ''));
    }
    [[240, 760, 22], [870, 800, 28], [720, 700, 14]].forEach((p) => sparkle(...p));
    if (t('cta')) { panel(322, 912, 436, 84, 42, '#fff4bd', 22); panel(328, 918, 424, 72, 36, grad(918, 72, ...GOLD), 0); text(t('cta'), 540, 956, 380, 42, '#3d2400'); }
    text(t('terms'), 540, 1045, 1000, 22, '#f3e3c3', { weight: 400 });
    if (imgs.logo || t('brand')) {
      poly([[0, 0], [265, 0], [210, 105], [0, 105]], '#0b0807'); ribbon([265, 0, 247, 35, 228, 70, 210, 105], 5); ribbon([0, 105, 70, 105, 140, 105, 210, 105], 5);
      if (imgs.logo) fit(imgs.logo, 22, 14, 180, 76); else text(t('brand'), 108, 52, 180, 60, grad(20, 60, ...GOLD), { weight: 600 });
    }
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

  function draw() {
    const th = THEMES[t('theme')] || THEMES.concrete, green = th.L, blue = th.R, promo = t('layout') === 'promo', cal = t('layout') === 'calendar';
    g.clearRect(0, 0, 1080, 1080);
    if (imgs.bg) fit(imgs.bg, 0, 0, 1080, 1080, true);
    else {
      g.fillStyle = grad(0, 1000, ...th.sky); g.fillRect(0, 0, 1080, 1080);
    }
    if (promo) scene();
    if (t('badge')) { panel(330, 28, 420, 82, 22, '#fff'); panel(337, 34, 406, 70, 17, grad(34, 70, '#f0323a', '#b30d17'), 0); text(t('badge'), 540, 72, 370, 46, '#fff'); }
    text(t('h1'), 540, 158, 900, 62, th.h1, { stroke: th.h1s, line: 12 });
    text(t('h2'), 540, 274, 990, 116, grad(217, 115, ...th.h2), { stroke: th.h2s, line: 18, depth: th.depth, grain: th.grain });
    if (t('theme') === 'gold') [[95, 215, 30], [985, 300, 24], [850, 140, 16], [200, 390, 18]].forEach((s) => sparkle(...s));
    if (imgs.logo && !promo && !cal) { panel(930, -20, 122, 148, 20, '#fff'); fit(imgs.logo, 941, 12, 100, 100); }

    if (cal) { calendar(); return; }
    const rows = table(promo ? 2 : 3).slice(0, 4);
    if (promo) { promoLayout(rows); return; }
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
      if (k === 'bg') return refs.style.length > 0 || (!builtIn && t(p));
      if (t('layout') === 'calendar' || (k === 'right' && t('layout') === 'promo')) return false;
      return refs.product.length > 0 || (!builtIn && t(p));
    };
    const jobs = [['bg', 'bgPrompt'], ['left', 'leftPrompt'], ['right', 'rightPrompt']].filter(([k, p]) => want(k, p));
    let n = 0;
    for (const [k, p] of jobs) {
      say(`กำลังสร้างรูป ${++n}/${jobs.length}...`);
      const extra = k === 'bg' ? 'photorealistic advertising background, calm empty space' : 'photorealistic product shot, isolated on pure white background, whole object visible, no shadow';
      const use = k === 'bg' ? refs.style : refs.product;
      const base = t(p) || (k === 'bg' ? 'advertising backdrop' : 'the product');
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
  $('[data-ai]').onclick = async (e) => {
    const say = (m) => { $('[data-say]').textContent = m; };
    const brief = $('[data-brief]').value.trim();
    if (!brief || !window.studioAI) return say('กรุณาใส่บรีฟก่อน');
    e.target.disabled = true; say('กำลังเขียนข้อความ...');
    try {
      const session = (await window.sb.auth.getSession()).data.session;
      const r = await fetch('/api/storyboard', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ step: 'compare', brand: '-', topic: brief }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      const out = JSON.parse(d.text.replace(/^```(json)?|```$/g, '').trim());
      [...FIELDS.map(([k]) => k).filter((k) => !['slogan', 'phone'].includes(k)), 'bgPrompt', 'leftPrompt', 'rightPrompt'].forEach((k) => { $(`[data-t="${k}"]`).value = Array.isArray(out[k]) ? out[k].join('\n') : out[k] || ''; });
      ['layout', 'theme'].forEach((k) => { const el = $(`[data-t="${k}"]`); if ([...el.options].some((o) => o.value === out[k])) el.value = out[k]; });
      // แผนออมรายเดือนใช้ปฏิทินเสมอ
      if (/ออม/.test(brief) && monthly()) { $('[data-t="layout"]').value = 'calendar'; $('[data-t="theme"]').value = 'gold'; }
      delete imgs.bg; delete imgs.left; delete imgs.right; await redraw(); await art();
    } catch (err) { say(err.message); }
    e.target.disabled = false;
  };
  // เรียกจากรายการที่ import: ใช้ข้อมูลเดิมทั้งหมด ไม่ต้องพิมพ์ซ้ำ
  window.autoTemplate = async (c) => {
    const brand = String(c.project || '').split(/[_\s(.-]/)[0];
    FIELDS.forEach(([k]) => { $(`[data-t="${k}"]`).value = ''; });
    delete imgs.bg; delete imgs.left; delete imgs.right;
    $('[data-t="brand"]').value = brand;
    $('[data-t="h2"]').value = c.title || '';
    $('[data-brief]').value = `แบรนด์ที่แสดงบนภาพ: ${brand}\nหัวข้อ: ${c.title}\nเป้าหมาย: ${c.objective || '-'}\nรายละเอียด: ${c.need || '-'}`;
    box.showModal();
    await redraw();
    await $('[data-ai]').onclick({ target: $('[data-ai]') });
  };
  $('[data-t="layout"]').addEventListener('change', () => redraw());
  $('[data-t="theme"]').addEventListener('change', () => redraw());
  $('[data-dl]').onclick = () => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'compare.png'; a.click(); };
  open.onclick = () => { box.showModal(); redraw(); };
  $('[data-close]').onclick = () => box.close();
})();
