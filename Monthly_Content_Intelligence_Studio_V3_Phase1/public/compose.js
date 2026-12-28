// ตัวจัดวางโพสต์: รับข้อความ ภาพ สี และฟอนต์ แล้ววางเป็นชิ้นที่ลากและแก้ได้
// ข้อความไทยวาดจากฟอนต์จริงเสมอ จึงไม่เพี้ยนเหมือนให้ AI วาดตัวหนังสือ
(() => {
  // ต้องตรงกับ LAYOUTS และ FONTS ใน api/storyboard.js
  const LAYOUTS = { touch: 'นิ้วแตะสินค้า', road: 'คำใหญ่กับสินค้า', life: 'คนใช้จริง', cover: 'ภาพเต็ม ข้อความล่าง', sky: 'ภาพเต็ม ข้อความบน', side: 'แบ่งครึ่ง', slant: 'ตัดเฉียง', frame: 'กรอบนิตยสาร', type: 'ตัวอักษรใหญ่', arch: 'ช่องโค้ง', card: 'การ์ดซ้อนภาพ', ticket: 'ตั๋วคูปอง', list: 'รายการข้อ', poster: 'แถบโปสเตอร์', bubble: 'วงกลมใหญ่' };
  const FONTS = { Prompt: 700, Kanit: 700, Anuphan: 700, 'IBM Plex Sans Thai': 700, 'Noto Serif Thai': 700, Trirong: 700, Chonburi: 400, Mitr: 600, 'Bai Jamjuree': 700, Itim: 400, Sriracha: 400, Pridi: 600 };
  const BODY = { Chonburi: 'Anuphan', Sriracha: 'Anuphan' }; // ฟอนต์หัวเรื่องที่อ่านยากเมื่อตัวเล็ก
  const RATIOS = { '1:1': 1080, '4:5': 1350, '9:16': 1920, '16:9': 608 };
  const W = 1080;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${Object.entries(FONTS).map(([n, w]) => `family=${n.replace(/ /g, '+')}${w === 400 ? '' : `:wght@400;${w}`}`).join('&')}&display=swap`;
  document.head.append(link);
  const linkReady = new Promise((ok) => { link.onload = ok; link.onerror = ok; setTimeout(ok, 6000); });
  async function loadFont(name) {
    await linkReady;
    const w = FONTS[name] || 700;
    await Promise.all([[400, name], [w, name], [400, BODY[name] || name]].map(([x, n]) => document.fonts.load(`${x} 40px "${n}"`, 'กขคABC123'))).catch(() => {});
  }

  // สี
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (h, or) => (/^#[0-9a-f]{6}$/i.test(h) ? h : or);
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
  const alpha = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
  const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // สีที่อ่านออกบนพื้น: ใช้สีที่อยากได้ก่อน ถ้าจางไปจึงเปลี่ยน
  const readable = (want, on, min = 4.5) => (contrast(want, on) >= min ? want : contrast('#ffffff', on) >= 3.2 && min <= 4.5 ? '#ffffff' : [mix(on, '#000000', 0.86), '#ffffff'].sort((a, b) => contrast(b, on) - contrast(a, on))[0]);

  // ข้อความ
  const pen = document.createElement('canvas').getContext('2d');
  const seg = window.Intl?.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  // คำที่พจนานุกรมของเบราว์เซอร์ตัดผิด เช่น เช็กราคา กลายเป็น เช็|กรา|คา
  const WHOLE = /(เช็ก|เช็ค|ราคา|เรียลไทม์|สตอรี่|คอนเทนต์|แอป|อัปเดต|ดีไซน์|เซ็ต|ลิงก์|เว็บไซต์|เดลิเวอรี|ไลฟ์สไตล์|โปรโมชัน|โปรโมชั่น|แคมเปญ|ดิจิทัล|พรีเมียม|แพ็กเกจ|เอ็กซ์คลูซีฟ|คอลเลกชัน)/;
  const cutWords = (t) => (seg ? [...seg.segment(t)].map((s) => s.segment) : t.split(/(\s+)/));
  const words = (t) => t.split(WHOLE).flatMap((x, i) => (i % 2 ? [x] : x ? cutWords(x) : []))
    .reduce((a, w) => { if (a.length && /^[ก-ฮ]$/.test(a.at(-1))) a[a.length - 1] += w; else a.push(w); return a; }, []); // พยัญชนะเดี่ยวไม่ใช่คำ
  const face = (font, weight, size) => `${weight} ${size}px "${font}", Anuphan, sans-serif`;
  const wide = (t) => pen.measureText(t).width;
  function breakLines(text, max) {
    const out = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const w of words(para)) {
        const alone = /^[\s,.!?ๆฯ%)\]”"]+$/.test(w); // เครื่องหมายเหล่านี้ห้ามขึ้นต้นบรรทัด
        if (line && !alone && wide(line + w) > max) {
          // ขึ้นบรรทัดใหม่ตรงช่องว่างก่อน เพราะภาษาไทยเว้นวรรคตามจบความ
          const gap = line.trimEnd().lastIndexOf(' ');
          if (/\S$/.test(line) && gap > 0 && wide(line.slice(0, gap)) > max * 0.34) { out.push(line.slice(0, gap).trim()); line = line.slice(gap + 1) + w; } else { out.push(line.trim()); line = w.trimStart(); }
        } else line += w;
      }
      if (line.trim()) out.push(line.trim());
    }
    return out;
  }
  function measure(text, { font, weight, size, w, lh, maxLines = 3 }) {
    let s = size, lines;
    for (; s > 14; s *= 0.95) {
      pen.font = face(font, weight, s);
      lines = breakLines(text, w);
      if (lines.length <= maxLines && lines.every((l) => wide(l) <= w)) break;
    }
    // เกลี่ยความยาวบรรทัด ไม่ให้เหลือคำเดียวค้างบรรทัดสุดท้าย
    if (lines.length > 1) {
      let lo = w * 0.5, hi = w;
      for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; const t = breakLines(text, mid); if (t.length === lines.length && t.every((l) => wide(l) <= mid)) hi = mid; else lo = mid; }
      lines = breakLines(text, hi);
    }
    return { lines, size: s, h: lines.length * s * lh };
  }

  function build(spec) {
    const H = RATIOS[spec.ratio] || 1080;
    const isWide = H < W, tall = H / W > 1.5;
    const font = spec.font || 'Prompt';
    const bold = FONTS[font] || 700;
    const body = BODY[font] || font;
    const bg = hex(spec.colors?.[0], '#16324f'), accent = hex(spec.colors?.[1], '#f2b035');
    const ink = readable(hex(spec.colors?.[2], '#ffffff'), bg, 3.2); // ตัวหนังสือบนภาพเป็นตัวใหญ่
    const pop = readable(accent, bg, 3); // สีเน้นสำหรับตัวหนังสือบนพื้น
    const onAccent = readable(ink, accent, 3.2);
    const c = { points: [], ...spec.copy };
    const hero = spec.hero || null; // สินค้าที่ตัดพื้นหลังแล้ว
    const number = String(c.number || '').trim();
    const showNumber = number && !String(c.head || '').includes(number);
    const M = isWide ? 48 : 72;
    const big = isWide ? 0.62 : tall ? 1.15 : 1;
    const items = [];
    let group = 0, focus = { x: 0, y: 0, w: W, h: H };
    const add = (o) => { items.push(o); return o; };
    const rect = (x, y, w, h, fill, o = {}) => add({ type: 'rect', x, y, w, h, fill, r: 0, ...o });
    const photo = (x, y, w, h, o = {}) => {
      focus = { x, y, w, h };
      if (spec.cut) { // ภาพเป็นสินค้าที่ตัดพื้นหลังแล้ว วางบนพื้นสีแทนการขยายเต็มกรอบ
        const it = add({ type: 'img', key: 'photo', img: null, empty: mix(bg, '#ffffff', 0.28), x, y, w, h, fixed: true, ...o });
        add({ type: 'img', img: spec.photo, fit: 'contain', shadow: true, fixed: true, x: x + w * 0.16, y: y + h * 0.12, w: w * 0.68, h: h * 0.76 });
        return it;
      } return add({ type: 'img', key: 'photo', img: spec.photo, empty: mix(bg, accent, 0.35), x, y, w, h, fixed: true, ...o }); };
    const text = (key, value, x, y, w, o) => {
      const p = { font: body, weight: 400, size: 32, lh: 1.5, align: 'left', color: ink, ...o };
      if (p.weight > 400) p.font = font;
      const m = measure(value, { ...p, w });
      return add({ ...p, type: 'text', key, text: value, x, y, w, ...m });
    };

    // วางบล็อกข้อความซ้อนกันในกล่อง ถ้าล้นจะย่อทั้งชุดจนพอดี
    function stack(b, list, o = {}) {
      const { align = 'left', anchor = 'top', color = ink, strong = pop, fill = accent, headSize = 100, headLines = 3 } = o;
      let blocks = list.filter((k) => ({ head: c.head, sub: c.sub, points: c.points.length, cta: c.cta, brand: c.brand && !spec.logo, number }[k]));
      const lay = (k) => blocks.map((name) => {
        if (name === 'head') return { name, gap: 0, ...measure(c.head, { font, weight: bold, size: headSize * big * k, w: b.w, lh: 1.28, maxLines: headLines }) };
        if (name === 'number') return { name, gap: 0, ...measure(number, { font, weight: bold, size: (o.numberSize || 260) * big * k, w: b.w, lh: 1.12, maxLines: 1 }) };
        if (name === 'sub') return { name, gap: 14 * k, ...measure(c.sub, { font: body, weight: 400, size: Math.max(isWide ? 22 : 28, 38 * big * k), w: b.w, lh: 1.5, maxLines: 3 }) };
        if (name === 'brand') return { name, gap: 0, ...measure(c.brand, { font, weight: bold, size: Math.max(20, 30 * big * k), w: b.w, lh: 1.6, maxLines: 1 }) };
        if (name === 'cta') { const s = Math.max(isWide ? 22 : 28, 34 * big * k); pen.font = face(font, bold, s); return { name, gap: 28 * k, size: s, lines: [c.cta], bw: Math.min(b.w, wide(c.cta) + s * 2), h: s * 2 }; }
        const rows = c.points.slice(0, 4).map((p) => measure(p, { font: body, weight: 400, size: Math.max(isWide ? 22 : 28, 36 * big * k), w: b.w - (align === 'left' ? 44 : 0), lh: 1.45, maxLines: 2 }));
        return { name, gap: 24 * k, rows, h: rows.reduce((n, r) => n + r.h + 8 * k, 0) };
      });
      let k = 1, m = lay(1);
      const total = () => m.reduce((n, x, i) => n + x.h + (i ? x.gap : 0), 0);
      while (total() > b.h && k > 0.3) {
        k *= 0.95;
        // ที่ไม่พอจริง ๆ ให้ตัดรายการจุดเด่นออก ดีกว่าย่อจนอ่านไม่ออก หน้าแก้ไขจะบอกผู้ใช้เอง
        if (k < 0.62 && blocks.length > 2 && blocks.includes('points')) { blocks = blocks.filter((x) => x !== 'points'); k = 1; }
        m = lay(k);
      }
      const sum = total();
      if (o.dry) return sum;
      let y = anchor === 'bottom' ? b.y + b.h - sum : anchor === 'middle' ? b.y + (b.h - sum) / 2 : b.y;
      const put = (key, value, mm, extra) => add({ type: 'text', key, text: value, font: body, weight: 400, lh: 1.5, align, color, x: b.x, y, w: b.w, ...mm, ...extra });
      m.forEach((x, i) => {
        if (i) y += x.gap;
        if (x.name === 'head') put('head', c.head, x, { font, weight: bold, lh: 1.28 });
        else if (x.name === 'number') put('number', number, x, { font, weight: bold, lh: 1.12, color: strong });
        else if (x.name === 'sub') put('sub', c.sub, x);
        else if (x.name === 'brand') put('brand', c.brand, x, { font, weight: bold, lh: 1.6, color: strong });
        else if (x.name === 'cta') {
          const bx = align === 'center' ? b.x + (b.w - x.bw) / 2 : b.x, g = ++group;
          rect(bx, y, x.bw, x.h, fill, { r: x.h / 2, g });
          add({ type: 'text', key: 'cta', text: c.cta, font, weight: bold, lh: 1.5, align: 'center', color: readable(ink, fill), x: bx, y: y + (x.h - x.size * 1.5) / 2, w: x.bw, size: x.size, lines: x.lines, h: x.size * 1.5, g });
        } else {
          let py = y;
          x.rows.forEach((r, n) => {
            const g = ++group;
            if (align === 'left') rect(b.x, py + r.size * 0.52, 22 * k + 4, 6, strong, { g });
            add({ type: 'text', key: `point${n}`, text: c.points[n], font: body, weight: 400, lh: 1.45, align, color, x: b.x + (align === 'left' ? 44 : 0), y: py, w: b.w - (align === 'left' ? 44 : 0), ...r, g });
            py += r.h + 8 * k;
          });
        }
        y += x.h;
      });
      return sum;
    }

    // ป้ายวงกลมตัวเลข
    const badge = (cx, cy, r, fill = accent) => {
      if (!showNumber) return;
      cx = Math.min(W - r - 24, Math.max(r + 24, cx)); cy = Math.min(H - r - 24, Math.max(r + 24, cy));
      const g = ++group;
      rect(cx - r, cy - r, r * 2, r * 2, fill, { r, g });
      const m = measure(number, { font, weight: bold, size: r * 0.95, w: r * 1.62, lh: 1.2, maxLines: /\s/.test(number) ? 2 : 1 });
      add({ type: 'text', key: 'number', text: number, font, weight: bold, lh: 1.2, align: 'center', color: readable(bg, fill), x: cx - r * 0.81, y: cy - m.h / 2, w: r * 1.62, ...m, g });
    };
    // ชื่อแบรนด์หรือโลโก้ที่มุม over = วางทับภาพ
    const mark = (x, y, { right = false, over = false, color = ink } = {}) => {
      if (spec.logo) {
        const h = isWide ? 56 : 76, w = Math.min(230, h * spec.logo.width / spec.logo.height), g = ++group, px = right ? x - w : x;
        if (over) rect(px - 16, y - 12, w + 32, h + 24, window.Cutout.isLight(spec.logo) ? readable(bg, '#ffffff', 2.5) : '#ffffff', { r: 14, g });
        add({ type: 'img', key: 'logo', img: spec.logo, fit: 'contain', x: px, y, w, h, g });
      } else if (c.brand) {
        const s = isWide ? 24 : 32;
        pen.font = face(font, bold, s);
        const w = Math.min(W * 0.5, wide(c.brand) + 4), g = ++group, px = right ? x - w : x;
        if (over) rect(px - 20, y - 6, w + 40, s * 1.5 + 12, bg, { r: (s * 1.5 + 12) / 2, g });
        text('brand', c.brand, px, y, w, { size: s, weight: bold, maxLines: 1, color, align: right ? 'right' : 'left', g });
      }
    };
    // แบ่งพื้นที่ภาพกับข้อความ แนวนอนวางซ้ายขวา แนวอื่นวางบนล่าง
    const areas = (p) => (isWide
      ? { ph: { x: W * 0.48, y: 0, w: W * 0.52, h: H }, tx: { x: M, y: M, w: W * 0.48 - M * 1.7, h: H - M * 2 } }
      : { ph: { x: 0, y: 0, w: W, h: H * p }, tx: { x: M, y: H * p + M * 0.7, w: W - M * 2, h: H * (1 - p) - M * 1.55 } });
    const boxed = (b, o) => photo(b.x, b.y, b.w, b.h, o);
    const base = () => rect(0, 0, W, H, bg, { fixed: true });

    // สินค้าเป็นพระเอก: รูปจริงที่ตัดพื้นหลังแล้วมาก่อน ถ้าไม่มีใช้ภาพที่สร้างมา
    const object = (cx, cy, size, deg) => {
      const im = hero || (spec.cut ? spec.photo : null);
      if (im) {
        const t = window.Cutout.tilt(im, deg), k = size / Math.max(t.width, t.height), w = t.width * k, h = t.height * k;
        return add({ type: 'img', key: 'product', img: t, fit: 'contain', shadow: 'deep', x: cx - w / 2, y: cy - h / 2, w, h });
      }
      const s = size * 0.86;
      return add({ type: 'img', key: 'photo', img: spec.photo, empty: mix(bg, accent, 0.35), r: 28, shadow: 'deep', x: cx - s / 2, y: cy - s / 2, w: s, h: s });
    };
    // แยกวรรคแรกของพาดหัวเป็นบรรทัดเล็ก ให้วรรคสำคัญใหญ่กว่า
    const halves = () => { const t = String(c.head || '').trim(), i = t.indexOf(' '); return i >= 4 && t.length - i > 5 ? [t.slice(0, i), t.slice(i + 1)] : ['', t]; };
    const curve = (list, n = 24) => { // จุดตามเส้นโค้ง [จุดเริ่ม, จุดดึง, จุดจบ]
      const [a, b, z] = list;
      return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((j) => u * u * a[j] + 2 * u * t * b[j] + t * t * z[j]); });
    };

    const draw = {
      // มือชี้แตะสินค้า ภาพมือเป็นไฟล์กลาง จึงไม่ใช้โควตาสร้างภาพและไม่เพี้ยน
      touch() {
        rect(0, 0, W, H, bg, { fixed: true });
        add({ type: 'glow', x: 0, y: 0, w: W, h: H, cx: 0.36, cy: 0.6, from: mix(bg, '#ffffff', 0.16), mid: bg, to: mix(bg, '#000000', 0.2), fixed: true });
        const safe = tall ? H * 0.13 : 0, k = isWide ? 0.78 : H / W > 1.1 ? 1.1 : 0.92, hw = 557 * k, hh = 657 * k;
        const hx = W + 78 * k - hw, hy = H + (isWide ? 90 : 110) * k - hh - safe * 1.35, size = isWide ? H * 0.74 : Math.min(560, H * 0.42);
        // วางให้ปลายนิ้วแตะบนขอบสินค้า
        const it = object(0, 0, size, isWide ? -8 : -12), tip = H / W > 1.1 ? 0.5 : 0.4;
        it.x = hx + 34 * k - it.w * (it.key === 'product' ? window.Cutout.edge(it.img, tip) : 1);
        it.y = hy + 21 * k - it.h * tip;
        if (it.x < 20) it.x = 20;
        if (spec.hand) add({ type: 'img', key: 'hand', img: spec.hand, fit: 'contain', shadow: 'touch', x: hx, y: hy, w: hw, h: hh + (tall ? 0 : 1), fixed: true });
        if (tall) rect(0, hy + hh - 1, W, H, bg, { fixed: true });
        const [lead, rest] = halves(), room = isWide ? W * 0.36 : W - M * 2, small = (isWide ? 34 : 64);
        mark(W - M, M * 0.8 + safe, { right: true });
        let y = M * 0.75 + safe;
        if (isWide) { stack({ x: M, y: M, w: room, h: H - M * 2 }, ['head', 'sub', 'cta'], { anchor: 'middle', headSize: 100, headLines: 4 }); focus = { x: W * 0.4, y: 0, w: W * 0.3, h: H }; return; }
        const g = ++group;
        const side = spec.logo || c.brand ? W * 0.62 : room; // บรรทัดแรกเว้นที่ให้โลโก้
        if (lead) { const a = text('head', lead, M, y, side, { size: small, weight: bold, lh: 1.4, maxLines: 1, g }); a.font = font; y += a.h; } else if (spec.logo || c.brand) y += 84;
        const b = text('head', rest, M, y, room, { size: 132 * (H / W > 1.1 ? 1 : 0.86), weight: bold, lh: 1.26, maxLines: 2, g });
        focus = { x: 0, y: y + b.h, w: W * 0.6, h: H * 0.4 };
        stack({ x: M, y: H * 0.8 - safe, w: Math.max(W * 0.46, hx + hw * 0.18 - M), h: H * 0.2 - M * (spec.note ? 1.15 : 0.8) }, ['sub', 'cta'].slice(0, H / W > 1.1 ? 2 : 1), { anchor: 'bottom' });
        badge(M + 100, y + b.h + 100, 100 * big);
      },
      // คำสำคัญคำเดียวใหญ่เต็มภาพ มีทางโค้งจากจุดเล็กมาหาสินค้า ไม่ต้องสร้างภาพถ้ามีรูปสินค้า
      road() {
        const paper = mix('#ffffff', bg, 0.02), onPaper = readable(bg, paper, 3), h0 = Math.min(H, 1420), oy = (H - h0) * 0.45;
        const at = (f) => oy + h0 * f;
        rect(0, 0, W, H, paper, { fixed: true });
        const t = String(c.head || '').trim(), key = c.big && t.includes(c.big) ? c.big : [...words(t)].sort((a, b) => b.length - a.length)[0] || '';
        const i = t.indexOf(key), before = t.slice(0, i).trim(), after = t.slice(i + key.length).trim();
        const cut = before.indexOf(' '), label = cut >= 4 ? before.slice(0, cut) : '', lead = cut >= 4 ? before.slice(cut + 1) : before;
        const ax = W * (isWide ? 0.7 : 0.54), ay = at(isWide ? 0.16 : 0.245), l = at(isWide ? 0.24 : 0.37), r = at(isWide ? 0.4 : 0.49);
        const hill = [...curve([[0, l], [W * 0.39, l - h0 * 0.022], [ax - 14, ay]]), ...curve([[ax + 14, ay], [ax + (W - ax) * 0.24, r - h0 * 0.075], [W, r]]), [W, H], [0, H]];
        add({ type: 'poly', x: 0, y: 0, w: W, h: H, pts: hill.map(([x, y]) => [x / W, y / H]), fill: bg, fixed: true });
        const px = W * (isWide ? 0.8 : 0.76), py = at(isWide ? 0.62 : 0.785), size = isWide ? H * 0.66 : Math.min(600, h0 * 0.43);
        const way = curve([[ax, ay + h0 * 0.03], [W * 0.66, at(0.43)], [px + W * 0.03, py - size * 0.42]], 26);
        if (!isWide) way.forEach(([x, y], n) => { // เส้นประ
          if (n % 2 || !way[n + 1]) return;
          const [x2, y2] = way[n + 1], len = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / len * 4.5, ny = (x2 - x) / len * 4.5;
          add({ type: 'poly', x: 0, y: 0, w: W, h: H, pts: [[x + nx, y + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x - nx, y - ny]].map(([m, k]) => [m / W, k / H]), fill: ink, fixed: true });
        });
        const s = isWide ? 26 : 44, place = /ไกล|ใกล้|ร้าน|สาขา|บ้าน|ส่ง|เดินทาง|ที่ไหน|ถึงที่/.test(t);
        if (place) { // หมุดแผนที่
          const cy = ay - s * 1.45, pin = [...Array.from({ length: 25 }, (_, n) => { const a = Math.PI * (0.86 + n / 24 * 1.28); return [ax + Math.cos(a) * s, cy + Math.sin(a) * s]; }), [ax, ay]];
          add({ type: 'poly', x: 0, y: 0, w: W, h: H, pts: pin.map(([x, y]) => [x / W, y / H]), fill: onPaper, fixed: true });
          rect(ax - s * 0.38, cy - s * 0.38, s * 0.76, s * 0.76, paper, { r: s, fixed: true });
        } else rect(ax - s * 0.5, ay - s * 0.9, s, s, onPaper, { r: s, fixed: true });
        const g = ++group;
        if (label) { const o = text('head', label, ax + s * 1.5, ay - s * 2.2, W - M * 0.5 - ax - s * 1.5, { size: isWide ? 28 : 46, weight: bold, lh: 1.4, maxLines: 1, color: onPaper, g }); o.font = font; }
        mark(M * 0.85, oy + M * 0.8, { color: onPaper, over: Boolean(spec.logo && window.Cutout.isLight(spec.logo)) });
        const x = M * 0.85, thing = object(px, py, size, 6), room = Math.min(W * 0.66, thing.x - x + (isWide ? 0 : 44));
        items.pop(); // วางทับตัวหนังสือ จึงใส่กลับหลังสุด
        let y = at(isWide ? 0.3 : 0.385);
        if (lead) y += text('head', lead, x, y, W * 0.52, { size: h0 * 0.077, weight: bold, lh: 1.3, maxLines: 1, g }).h * 0.94;
        const bigText = text('head', key, x - 8, y, room, { size: h0 * 0.28, weight: bold, lh: 1.14, maxLines: 1, g });
        y += bigText.h;
        if (after) y += text('head', after, x, y, W * 0.47, { size: h0 * 0.066, weight: bold, lh: 1.3, maxLines: 2, g }).h;
        const end = tall ? at(1) - 30 : H - M * 0.7;
        if (end - y > 60) stack({ x, y: y + 12, w: W * 0.47, h: end - y - 12 }, ['sub', 'cta'].slice(0, end - y > 210 ? 2 : 1), { anchor: 'top' });
        items.push(thing);
        focus = { x: W * 0.5, y: py - size / 2, w: W * 0.5, h: size };
        badge(W - M - 80, at(0.3), 88 * big, accent);
      },
      // ภาพคนในชีวิตจริง พาดหัวบนพื้นอ่อน แถบสีแบรนด์ด้านล่างมีสินค้าจริง
      life() {
        const paper = mix('#ffffff', bg, 0.06), dark = readable(bg, paper, 3), safe = tall ? H * 0.13 : 0;
        rect(0, 0, W, H, paper, { fixed: true });
        const band = isWide ? 108 : Math.round(Math.min(230, H * 0.17)), foot = tall ? H * 0.17 : 0, by = H - band - foot;
        if (isWide) photo(W * 0.4, 0, W * 0.6, by); else { const top = H * 0.1 + safe * 0.4; photo(0, top, W, tall ? (by - top) * 1.12 : H); }
        const box = isWide ? { x: M, y: M * 0.8, w: W * 0.42, h: by - M * 1.6 } : { x: M * 0.85, y: M * 0.6 + safe, w: W - M * 1.7, h: H * (tall ? 0.17 : 0.24) };
        const o = { color: dark, strong: dark, headSize: isWide ? 100 : 122, headLines: isWide ? 3 : 2 };
        const end = box.y + stack(box, ['head'], { ...o, dry: true });
        if (isWide) rect(0, 0, W * 0.46, by, paper, { fixed: true });
        else add({ type: 'grad', x: 0, y: 0, w: W, h: end + H * 0.13, from: paper, mid: alpha(paper, 0.94), stop: (end - 20) / (end + H * 0.13), to: alpha(paper, 0), fixed: true });
        stack(box, ['head'], { ...o, anchor: isWide ? 'middle' : 'top' });
        rect(0, by, W, H - by, bg, { fixed: true });
        const im = hero || (spec.cut ? spec.photo : null);
        let x = M * 0.85;
        if (im) { object(x + band * 0.5, by + band * 0.34, band * 1.3, 10); x += band * 1.12; }
        const right = spec.logo || c.brand ? 260 : M;
        stack({ x, y: by + 16, w: W - x - right, h: band - 32 }, c.sub ? ['sub'] : ['cta'], { anchor: 'middle' });
        mark(W - M * 0.85, by + (band - (isWide ? 56 : 76)) / 2, { right: true });
        focus = { x: 0, y: end, w: W, h: by - end };
        badge(W - M - 100, by - 60, 100 * big);
      },
      cover() {
        photo(0, 0, W, H);
        // ไล่สีให้ทึบพอตั้งแต่บรรทัดแรกของข้อความ จะสั้นหรือยาวก็อ่านออก
        const at = { x: M, y: H * 0.45, w: W - M * 2, h: H * 0.55 - M }, o = { anchor: 'bottom', headSize: 104, headLines: 2 };
        // ข้อความสูงเกินไปจะบังภาพ แบบนี้จึงตัดจุดเด่นออกก่อน
        const full = ['head', 'sub', 'points', 'cta'], list = stack(at, full, { ...o, dry: true }) > H * 0.36 ? ['head', 'sub', 'cta'] : full;
        const fade = H * 0.14, top = H - M - stack(at, list, { ...o, dry: true }), y = top - fade;
        add({ type: 'grad', x: 0, y, w: W, h: H - y + 1, from: alpha(bg, 0), mid: alpha(bg, 0.9), stop: (fade + 10) / (H - y), to: alpha(bg, 0.94), fixed: true });
        stack(at, list, o);
        mark(M, M, { over: true });
        badge(W - M - 100 * big, M + 100 * big, 100 * big);
        focus = { x: 0, y: 0, w: W, h: H * 0.5 };
      },
      sky() {
        photo(0, 0, W, H);
        const at = { x: M, y: M * 0.9, w: W - M * 2, h: H * 0.4 }, list = ['brand', 'head', 'sub', 'cta'], o = { align: 'center', headSize: 108, headLines: 2 };
        const end = at.y + stack(at, list, { ...o, dry: true });
        add({ type: 'grad', x: 0, y: -1, w: W, h: end + H * 0.2, from: alpha(bg, 0.98), mid: alpha(bg, 0.88), stop: end / (end + H * 0.2), to: alpha(bg, 0), fixed: true });
        stack(at, list, o);
        if (spec.logo) mark(M, H - M - 76, { over: true });
        const n = Math.min(3, c.points.length);
        if (n) {
          const h = isWide ? 84 : 132, y = H - h;
          rect(0, y, W, h, bg, { fixed: true });
          c.points.slice(0, n).forEach((p, i) => {
            const w = (W - M * 2) / n, m = measure(p, { font: body, weight: 400, size: 32 * (isWide ? 0.75 : 1), w: w - 36, lh: 1.4, maxLines: 2 });
            if (i) rect(M + i * w, y + h * 0.28, 2, h * 0.44, alpha(ink, 0.4), { fixed: true });
            add({ type: 'text', key: `point${i}`, text: p, font: body, weight: 400, lh: 1.4, align: 'center', color: ink, x: M + i * w + 18, y: y + (h - m.h) / 2, w: w - 36, ...m });
          });
        }
        badge(W - M - 95 * big, H * 0.7, 105 * big);
        focus = { x: 0, y: H * 0.42, w: W, h: H * 0.45 };
      },
      side() {
        base();
        if (tall) { photo(0, 0, W, H * 0.5); stack({ x: M, y: H * 0.5 + M, w: W - M * 2, h: H * 0.5 - M * 2 }, ['brand', 'head', 'sub', 'points', 'cta'], { headSize: 112 }); badge(W - M - 120, H * 0.5, 130); if (spec.logo) mark(M, M, { over: true }); return; }
        const cut = W * 0.5;
        photo(cut, 0, W - cut, H);
        mark(M, M);
        stack({ x: M, y: M + 110 * big, w: cut - M * 1.6, h: H - M * 2 - 110 * big }, ['head', 'sub', 'points', 'cta'], { anchor: 'bottom', headSize: 92, headLines: 4 });
        badge(W - M - 60 * big, M + 60 * big, 115 * big);
      },
      slant() {
        base();
        if (isWide) {
          add({ type: 'poly', x: W * 0.42, y: 0, w: W * 0.58, h: H, pts: [[0.22, 0], [1, 0], [1, 1], [0, 1]], fill: accent, fixed: true });
          photo(W * 0.45, 0, W * 0.55, H, { shape: 'poly', pts: [[0.23, 0], [1, 0], [1, 1], [0, 1]] });
          stack({ x: M, y: M, w: W * 0.36, h: H - M * 2 }, ['brand', 'head', 'sub', 'cta'], { anchor: 'middle', headSize: 100 });
          badge(W - M, H - M, 78);
          return;
        }
        add({ type: 'poly', x: 0, y: 0, w: W, h: H * 0.625, pts: [[0, 0], [1, 0], [1, 0.8], [0, 1]], fill: accent, fixed: true });
        photo(0, 0, W, H * 0.6, { shape: 'poly', pts: [[0, 0], [1, 0], [1, 0.79], [0, 1]] });
        stack({ x: M, y: H * 0.645, w: W - M * 2, h: H * 0.355 - M * 0.9 }, ['head', 'sub', 'points', 'cta'], { anchor: 'middle', headSize: 104, headLines: 2 });
        mark(M, M, { over: true });
        badge(W - M - 110 * big, H * 0.5, 120 * big);
      },
      frame() {
        base();
        if (isWide) { photo(W * 0.5, M, W * 0.5 - M, H - M * 2); stack({ x: M, y: M, w: W * 0.5 - M * 2, h: H - M * 2 }, ['brand', 'head', 'sub', 'cta'], { anchor: 'bottom', headSize: 104 }); badge(W - M, H - M, 78); return; }
        const ph = H * (tall ? 0.58 : 0.55);
        const by = M * 0.55;
        mark(M, by);
        const top = by + (spec.logo ? 100 : 72);
        photo(M, top, W - M * 2, ph - top + M);
        const y = ph + M * 1.45, h = H - y - M * 0.9;
        const side = (c.sub || c.points.length || c.cta) && !tall;
        if (side) {
          stack({ x: M, y, w: W * 0.47, h }, ['head'], { headSize: 92, headLines: 3 });
          stack({ x: M + W * 0.51, y: y + 14, w: W * 0.49 - M * 2, h: h - 14 }, c.points.length ? ['points', 'cta'] : ['sub', 'cta']);
        } else stack({ x: M, y, w: W - M * 2, h }, ['head', 'sub', 'points', 'cta'], { headSize: 120 });
        badge(W - M * 1.2 - 90, top + 60, 105);
      },
      type() {
        base();
        const d = isWide ? H * 0.9 : tall ? W * 0.95 : W * 0.6;
        photo(W - d * 0.86, H - d * 0.86, d, d, { shape: 'circle' });
        mark(M, M * 0.85);
        const y = M + 80 * big;
        if (tall) stack({ x: M, y, w: W - M * 2, h: H - d * 0.86 - y - 40 }, ['head', 'sub', 'cta'], { headSize: 170, headLines: 4 });
        else stack({ x: M, y, w: isWide ? W * 0.56 : W - M * 2, h: isWide ? H * 0.5 : H * 0.46 }, ['head'], { headSize: isWide ? 150 : 190, headLines: 3 });
        if (!tall) stack({ x: M, y: H * 0.6, w: W * (isWide ? 0.45 : 0.36), h: H * 0.4 - M }, ['sub', 'cta'], { anchor: 'bottom' });
        badge(W - d * 0.86 + 40, H - d * 0.62, 92 * big);
      },
      arch() {
        base();
        if (isWide) { photo(W * 0.58, M, W * 0.42 - M, H - M, { shape: 'arch' }); stack({ x: M, y: M, w: W * 0.5 - M, h: H - M * 2 }, ['brand', 'head', 'sub', 'cta'], { anchor: 'middle', headSize: 104 }); badge(W * 0.58, H * 0.75, 78); return; }
        const w = W * (tall ? 0.78 : 0.56), h = H * 0.53;
        add({ type: 'img', x: (W - w) / 2 - 22, y: M * 0.7, w: w + 44, h: h + 22, shape: 'arch', empty: accent, fixed: true });
        photo((W - w) / 2, M * 0.7 + 22, w, h, { shape: 'arch' });
        const y = h + M * 0.7 + 22 + 34;
        stack({ x: M, y, w: W - M * 2, h: H - y - M * 0.7 }, ['brand', 'head', 'sub', 'points', 'cta'].filter((k) => k !== 'points' || tall), { align: 'center', anchor: 'middle', headSize: 96, headLines: 2 });
        if (spec.logo) mark(M * 0.7, M * 0.7);
        badge((W + w) / 2, h * 0.86, 112 * big);
      },
      card() {
        photo(0, 0, W, H);
        const m = isWide ? 32 : 52, p = isWide ? 34 : 50;
        const w = isWide ? W * 0.5 : tall ? W - m * 2 : W * 0.7, list = ['head', 'sub', 'points', 'cta'], o = { headSize: 80 };
        const inner = { x: m + p, y: 0, w: w - p * 2, h: H * (isWide ? 0.78 : 0.5) };
        const h = stack(inner, list, { ...o, dry: true }) + p * 2;
        rect(m, H - m - h, w, h, bg, { r: 6, fixed: true });
        rect(m, H - m - h, 12, h, accent, { fixed: true });
        stack({ ...inner, y: H - m - h + p }, list, o);
        mark(m + 20, m + 12, { over: true });
        badge(m + w - 10, H - m - h, 100 * big);
        focus = { x: 0, y: 0, w: W, h: H * 0.5 };
      },
      ticket() {
        photo(0, 0, W, H);
        rect(0, 0, W, H, alpha(bg, 0.66), { fixed: true });
        const x = isWide ? W * 0.06 : M * 0.95, y = isWide ? M * 0.7 : H * (tall ? 0.2 : 0.13), w = W - x * 2, h = H - y * (isWide ? 2 : 1) - (isWide ? 0 : H * (tall ? 0.16 : 0.08));
        const paper = mix('#ffffff', accent, 0.1), dark = readable(bg, paper, 6), cut = isWide ? 0.58 : 0.62;
        add({ type: 'ticket', x, y, w, h, cut, side: isWide, fill: paper, line: mix(paper, dark, 0.35), fixed: true });
        const p = isWide ? 40 : 58, o = { align: 'center', anchor: 'middle', color: dark, strong: readable(accent, paper, 3) === accent ? accent : dark, fill: dark };
        const lower = c.points.length ? ['points', 'cta'] : ['sub', 'cta'];
        const first = number ? ['head', 'number', ...(c.points.length ? ['sub'] : [])] : ['head', ...(c.points.length ? ['sub'] : [])];
        if (isWide) { stack({ x: x + p, y: y + p * 0.6, w: w * cut - p * 2, h: h - p * 1.2 }, first, { ...o, headSize: 84, headLines: 2 }); stack({ x: x + w * cut + p, y: y + p * 0.6, w: w * (1 - cut) - p * 2, h: h - p * 1.2 }, lower, o); }
        else { stack({ x: x + p, y: y + p * 0.6, w: w - p * 2, h: h * cut - p * 1.1 }, first, { ...o, headSize: number ? 76 : 130, headLines: number ? 2 : 3, numberSize: 280 }); stack({ x: x + p, y: y + h * cut + p * 0.6, w: w - p * 2, h: h * (1 - cut) - p * 1.2 }, lower, o); }
        if (!isWide) mark(M, M * 0.6, { over: Boolean(spec.logo) });
        focus = { x: 0, y: H * 0.7, w: W * 0.3, h: H * 0.3 };
      },
      list() {
        base();
        const n = Math.min(4, c.points.length), a = areas(n ? 0.42 : 0.55);
        boxed(a.ph);
        const headH = a.tx.h * (n ? (tall ? 0.36 : 0.4) : 1);
        stack({ ...a.tx, h: headH }, n ? ['head', 'sub'] : ['head', 'sub', 'cta'], { headSize: 84, headLines: 2 });
        if (n) {
          const cols = tall || isWide ? 1 : 2, rows = Math.ceil(n / cols), top = a.tx.y + headH + 18, foot = c.cta ? 96 * big : 0, rh = (a.tx.h - headH - 18 - foot) / rows, cw = a.tx.w / cols;
          c.points.slice(0, n).forEach((p, i) => {
            const px = a.tx.x + (i % cols) * cw, py = top + Math.floor(i / cols) * rh, g = ++group, s = Math.min(72 * big, rh * 0.7);
            text(`no${i}`, String(i + 1), px, py + (rh - s * 1.2) / 2, s * 0.9, { size: s, weight: bold, lh: 1.2, color: pop, maxLines: 1, g });
            const m = measure(p, { font: body, weight: 400, size: Math.min(34 * big + 4, rh * 0.42), w: cw - s - 26, lh: 1.35, maxLines: 2 });
            add({ type: 'text', key: `point${i}`, text: p, font: body, weight: 400, lh: 1.35, align: 'left', color: ink, x: px + s, y: py + (rh - m.h) / 2, w: cw - s - 26, ...m, g });
          });
        }
        if (n && c.cta) stack({ x: a.tx.x, y: a.tx.y + a.tx.h - 80 * big, w: a.tx.w, h: 80 * big }, ['cta']);
        mark(isWide ? W - M : M, M, { over: true, right: isWide });
        badge(W - M - 100 * big, a.ph.y + a.ph.h - (isWide ? 130 : 20), 100 * big);
      },
      poster() {
        photo(0, 0, W, H);
        add({ type: 'grad', x: 0, y: H * 0.55, w: W, h: H * 0.45 + 1, from: alpha(bg, 0), mid: alpha(bg, 0.45), to: alpha(bg, 0.8), fixed: true });
        const room = isWide ? W * 0.72 : W - M * 2;
        const m = measure(c.head || '', { font, weight: bold, size: 128 * big, w: room - 60, lh: 1.36, maxLines: tall ? 4 : 3 });
        const lh = m.size * 1.36;
        const subH = c.sub ? 76 * (isWide ? 0.7 : 1) : 0;
        let y = H - M - subH - m.lines.length * lh - (c.cta ? 90 * big : 0);
        const g = ++group;
        m.lines.forEach((l, i) => { pen.font = face(font, bold, m.size); rect(M, y + i * lh, wide(l) + 52, lh + 1, accent, { g }); });
        if (c.head) add({ type: 'text', key: 'head', text: c.head, font, weight: bold, lh: 1.36, align: 'left', color: onAccent, x: M + 26, y, w: room, ...m, g });
        y += m.lines.length * lh;
        if (c.sub) {
          const s = measure(c.sub, { font: body, weight: 400, size: subH * 0.45, w: room - 52, lh: 1.5, maxLines: 1 }), g2 = ++group;
          pen.font = face(body, 400, s.size);
          rect(M, y, wide(s.lines[0] || '') + 52, subH, bg, { g: g2 });
          add({ type: 'text', key: 'sub', text: c.sub, font: body, weight: 400, lh: 1.5, align: 'left', color: ink, x: M + 26, y: y + (subH - s.h) / 2, w: room - 52, ...s, g: g2 });
          y += subH;
        }
        if (c.cta) text('cta', c.cta, M, y + 24 * big, room, { size: 36 * big, weight: bold, maxLines: 1, color: readable('#ffffff', mix(bg, '#000000', 0.2)) });
        mark(W - M, M, { right: true, over: true });
        badge(M + 110 * big, M + 110 * big, 120 * big);
        focus = { x: 0, y: H * 0.1, w: W, h: H * 0.45 };
      },
      bubble() {
        base();
        const d = isWide ? H * 0.98 : W * (tall ? 0.96 : 0.7), cx = isWide ? W * 0.76 : W * 0.6, cy = isWide ? H * 0.5 : d * 0.5 - (tall ? 10 : 42);
        rect(cx - d * 0.6, cy - d * 0.52, d * 1.08, d * 1.08, mix(bg, accent, 0.28), { r: d * 0.54, fixed: true });
        photo(cx - d / 2, cy - d / 2, d, d, { shape: 'circle' });
        mark(M, M);
        if (isWide) stack({ x: M, y: M + 70, w: W * 0.44, h: H - M * 2 - 70 }, ['head', 'sub', 'cta'], { anchor: 'middle', headSize: 110 });
        else { const y = cy + d * 0.5 + (tall ? 90 : 40); stack({ x: M, y, w: W - M * 2, h: H - y - M * 0.8 }, ['head', 'sub', 'points', 'cta'].filter((k) => k !== 'points' || tall), { anchor: 'bottom', headSize: 108, headLines: 2 }); }
        badge(cx - d * 0.42, cy + d * 0.26, 118 * big);
      }
    };
    (draw[spec.layout] || draw.cover)();
    // สินค้าจริงที่อัปโหลด วางในส่วนภาพของแบบนั้น
    (['touch', 'road', 'life'].includes(spec.layout) ? [] : spec.products || []).forEach((img, i, all) => {
      const w = focus.w * (all.length > 1 ? 0.62 / all.length : 0.56), h = focus.h * 0.78;
      const at = items.findIndex((x) => x.type === 'text' || x.g);
      items.splice(at < 0 ? items.length : at, 0, { type: 'img', key: 'product', img, fit: 'contain', shadow: true, x: focus.x + focus.w * (0.5 + (i - (all.length - 1) / 2) * 0.32) - w / 2, y: focus.y + focus.h * 0.14, w, h });
    });
    // ป้ายบอกว่าภาพสร้างด้วย AI วางที่มุมภาพที่ไม่ทับข้อความ
    if (spec.note) {
      const size = isWide ? 20 : 26, pad = 14, gap = 24;
      pen.font = face('Anuphan', 400, size);
      const w = Math.ceil(wide(spec.note)) + pad * 2 + 2, h = Math.round(size * 1.5) + 8;
      const pic = items.find((x) => x.key === 'photo') || { x: 0, y: 0, w: W, h: H };
      const [l, t, r, b] = [Math.max(0, pic.x), Math.max(0, pic.y), Math.min(W, pic.x + pic.w), Math.min(H, pic.y + pic.h)];
      const spots = [];
      for (const [x0, y0, x1, y1] of [[l, t, r, b], [0, 0, W, H]]) for (const y of [y1 - gap - h, y0 + gap, (y0 + y1 - h) / 2]) for (const x of [x1 - gap - w, x0 + gap, (x0 + x1 - w) / 2]) spots.push([x, y]);
      for (let y = b - gap - h; y > t; y -= 40) spots.push([r - gap - w, y], [l + gap, y]);
      const busy = items.filter((x) => x.type === 'text' || x.g || x.key === 'product' || x.key === 'hand' || x.type === 'ticket' || (x.fixed && x.key !== 'photo' && x.type === 'rect' && x.w * x.h < W * H * 0.6));
      if (tall) busy.push({ x: 0, y: 0, w: W, h: H * 0.14 }, { x: 0, y: H * 0.8, w: W, h: H * 0.2 }); // ปุ่มของแอปบังช่วงบนและล่างของสตอรี่
      const cover = ([x, y]) => busy.reduce((n, i) => n + Math.max(0, Math.min(x + w, i.x + i.w) - Math.max(x, i.x) + 8) * Math.max(0, Math.min(y + h, i.y + i.h) - Math.max(y, i.y) + 8), 0);
      const [x, y] = spots.find((p) => !cover(p)) || spots.sort((p, q) => cover(p) - cover(q))[0], g = ++group;
      rect(x, y, w, h, 'rgba(0,0,0,0.55)', { r: 6, g });
      add({ type: 'text', key: 'note', text: spec.note, font: 'Anuphan', weight: 400, lh: 1.5, align: 'center', color: '#ffffff', x, y: y + 4, w, size, lines: [spec.note], h: size * 1.5, g });
    }
    return items;
  }

  function path(g, it) {
    const { x, y, w, h } = it;
    g.beginPath();
    if (it.shape === 'circle') g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7);
    else if (it.shape === 'arch') { const r = w / 2; g.moveTo(x, y + h); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); }
    else if (it.pts) { it.pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * w, y + b * h)); g.closePath(); }
    else if (it.type === 'ticket') {
      const n = 30, r = 22;
      if (it.side) { const c = x + w * it.cut; g.moveTo(x + r, y); g.lineTo(c - n, y); g.arc(c, y, n, Math.PI, 0, true); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r); g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r); g.lineTo(c + n, y + h); g.arc(c, y + h, n, 0, Math.PI, true); g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); }
      else { const c = y + h * it.cut; g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r); g.lineTo(x + w, c - n); g.arc(x + w, c, n, -Math.PI / 2, Math.PI / 2, true); g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r); g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r); g.lineTo(x, c + n); g.arc(x, c, n, Math.PI / 2, -Math.PI / 2, true); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); }
      g.closePath();
    } else g.roundRect(x, y, w, h, Math.min(it.r || 0, w / 2, h / 2));
  }

  // เงา: ขนาดคิดเป็นพิกเซลจริงของ canvas จึงต้องคูณตามขนาดที่วาด
  function shade(g, kind) {
    if (!kind) return;
    const k = g.getTransform().a, [x, y, blur, a] = kind === 'deep' ? [16, 34, 46, 0.48] : kind === 'touch' ? [-10, 22, 20, 0.42] : [0, 18, 36, 0.35];
    g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = blur * k; g.shadowOffsetX = x * k; g.shadowOffsetY = y * k;
  }
  function paint(g, it) {
    g.save();
    if (it.type === 'text') {
      g.font = face(it.font, it.weight, it.size);
      g.fillStyle = it.color;
      g.textAlign = it.align;
      g.textBaseline = 'alphabetic';
      const x = it.align === 'center' ? it.x + it.w / 2 : it.align === 'right' ? it.x + it.w : it.x;
      it.lines.forEach((l, i) => g.fillText(l, x, it.y + (i + 0.5) * it.size * it.lh + it.size * 0.3));
    } else if (it.type === 'grad') {
      const f = g.createLinearGradient(0, it.y, 0, it.y + it.h);
      f.addColorStop(0, it.from); f.addColorStop(it.stop || 0.55, it.mid); f.addColorStop(1, it.to);
      g.fillStyle = f; g.fillRect(it.x, it.y, it.w, it.h);
    } else if (it.type === 'glow') {
      const f = g.createRadialGradient(it.x + it.w * it.cx, it.y + it.h * it.cy, 0, it.x + it.w * it.cx, it.y + it.h * it.cy, Math.max(it.w, it.h) * 0.8);
      f.addColorStop(0, it.from); f.addColorStop(0.45, it.mid); f.addColorStop(1, it.to);
      g.fillStyle = f; g.fillRect(it.x, it.y, it.w, it.h);
    } else if (it.type === 'img' && it.fit === 'contain') {
      const k = Math.min(it.w / it.img.width, it.h / it.img.height), w = it.img.width * k, h = it.img.height * k;
      shade(g, it.shadow);
      g.drawImage(it.img, it.x + (it.w - w) / 2, it.y + (it.h - h) / 2, w, h);
    } else if (it.type === 'img') {
      path(g, it);
      if (it.shadow) { g.save(); shade(g, it.shadow); g.fillStyle = '#fff'; g.fill(); g.restore(); }
      if (!it.img) { g.fillStyle = it.empty; g.fill(); } else {
        g.clip();
        const k = Math.max(it.w / it.img.width, it.h / it.img.height), sw = it.w / k, sh = it.h / k;
        g.drawImage(it.img, (it.img.width - sw) / 2, (it.img.height - sh) / 2, sw, sh, it.x, it.y, it.w, it.h);
      }
    } else {
      path(g, it); g.fillStyle = it.fill; g.fill();
      if (it.type === 'ticket') {
        g.strokeStyle = it.line; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath();
        if (it.side) { const c = it.x + it.w * it.cut; g.moveTo(c, it.y + 42); g.lineTo(c, it.y + it.h - 42); } else { const c = it.y + it.h * it.cut; g.moveTo(it.x + 42, c); g.lineTo(it.x + it.w - 42, c); }
        g.stroke();
      }
    }
    g.restore();
  }

  function draw(canvas, items, ratio, scale = 1) {
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round((RATIOS[ratio] || 1080) * scale);
    const g = canvas.getContext('2d');
    g.scale(scale, scale);
    items.forEach((it) => paint(g, it));
  }

  // สไลด์ที่ข้อความและภาพแยกชิ้น เปิดแก้ต่อใน PowerPoint หรือนำเข้า Canva ได้
  function toSlide(deck, items, ratio) {
    const H = RATIOS[ratio] || 1080, k = 10 / W;
    const slide = deck.addSlide();
    const at = (o) => ({ x: o.x * k, y: o.y * k, w: o.w * k, h: o.h * k });
    items.forEach((it) => {
      if (it.w <= 0 || it.h <= 0) return;
      if (it.type === 'text') {
        const pad = it.size * 0.4; // ฟอนต์ในโปรแกรมอื่นกว้างต่างกันเล็กน้อย เผื่อไว้ไม่ให้ตัดบรรทัดเอง
        const x = it.align === 'left' ? it.x : it.align === 'right' ? it.x - pad * 2 : it.x - pad;
        slide.addText(it.lines.join('\n'), { ...at({ ...it, x, w: it.w + pad * 2 }), fontFace: it.font, fontSize: Math.round(it.size * k * 72 * 10) / 10, bold: it.weight > 400, color: it.color.slice(1), align: it.align, valign: 'middle', margin: 0, lineSpacingMultiple: Math.min(1, it.lh / 1.5) });
      } else if (it.type === 'rect' && it.fill[0] === '#') {
        slide.addShape(it.r ? deck.ShapeType.roundRect : deck.ShapeType.rect, { ...at(it), fill: { color: it.fill.slice(1) }, ...(it.r ? { rectRadius: Math.min(it.r, it.h / 2, it.w / 2) * k } : {}) });
      } else {
        const m = it.shadow ? 90 : 0; // เผื่อที่ให้เงา
        const x = Math.max(0, it.x - m), y = Math.max(0, it.y - m), w = Math.min(W, it.x + it.w + m) - x, h = Math.min(H, it.y + it.h + m) - y;
        if (w <= 0 || h <= 0) return;
        const cv = document.createElement('canvas');
        cv.width = Math.round(w); cv.height = Math.round(h);
        const g = cv.getContext('2d'); g.translate(-x, -y); paint(g, it);
        const solid = it.key === 'photo' && !it.shape && !it.shadow && !it.r && it.img;
        slide.addImage({ data: cv.toDataURL(solid ? 'image/jpeg' : 'image/png', 0.92), ...at({ x, y, w, h }) });
      }
    });
  }
  async function pptx(pages, ratio, fileName) {
    const deck = new window.PptxGenJS();
    deck.defineLayout({ name: 'POST', width: 10, height: (RATIOS[ratio] || 1080) / 108 });
    deck.layout = 'POST';
    pages.forEach((items) => toSlide(deck, items, ratio));
    if (!fileName) return deck.write({ outputType: 'blob' });
    return deck.writeFile({ fileName });
  }

  window.Compose = { SIGN: ['touch', 'road', 'life'], LAYOUTS, FONTS, RATIOS, loadFont, build, draw, pptx };
})();
