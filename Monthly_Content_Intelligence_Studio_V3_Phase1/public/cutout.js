// ตัดพื้นหลังรูปสินค้าในเบราว์เซอร์ ใช้ได้กับรูปที่พื้นหลังเรียบ ไม่ใช้ AI และไม่ส่งรูปออกไปไหน
(() => {
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  // คืน canvas ที่เหลือเฉพาะตัวสินค้า หรือ null ถ้าแยกจากพื้นหลังไม่ได้
  function from(im, max = 760) {
    const k = Math.min(1, max / Math.max(im.width, im.height)), c = canvas(im.width * k, im.height * k), W = c.width, H = c.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, W, H);
    const pic = g.getImageData(0, 0, W, H), d = pic.data, N = W * H;
    const edge = [];
    for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x);
    for (let y = 1; y < H - 1; y++) edge.push(y * W, y * W + W - 1);
    const out = new Uint8Array(N); // 1 = พื้นหลัง
    if (edge.filter((p) => d[p * 4 + 3] < 40).length > edge.length * 0.5) {
      for (let p = 0; p < N; p++) out[p] = d[p * 4 + 3] < 40 ? 1 : 0;
    } else {
      const mid = [0, 1, 2].map((i) => edge.map((p) => d[p * 4 + i]).sort((a, b) => a - b)[edge.length >> 1]);
      const far = (p) => Math.hypot(d[p * 4] - mid[0], d[p * 4 + 1] - mid[1], d[p * 4 + 2] - mid[2]);
      // พื้นหลังสีสด: เงาบนพื้นคือสีเดิมที่เข้มลง จึงนับเป็นพื้นหลัง (ใช้กับพื้นขาวหรือเทาไม่ได้ เพราะจะกินสินค้าสีเทาและดำ)
      const vivid = Math.max(...mid) - Math.min(...mid) > 90, sum = mid.reduce((n, v) => n + v * v, 0);
      const shaded = (p) => {
        if (!vivid) return false;
        const c = [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]], s = c.reduce((n, v, i) => n + v * mid[i], 0) / sum;
        return s > 0.3 && s < 1.3 && Math.hypot(...c.map((v, i) => v - mid[i] * s)) < 6 + 26 * s;
      };
      const like = edge.filter((p) => far(p) < 70 || shaded(p));
      if (like.length < edge.length * 0.85) return null; // พื้นหลังไม่เรียบ
      // เติมจากขอบเข้าไป เงานุ่มค่อย ๆ เปลี่ยนสีจึงนับเป็นพื้นหลังด้วย
      const queue = like; queue.forEach((p) => { out[p] = 1; });
      for (let n = 0; n < queue.length; n++) {
        const p = queue[n], x = p % W;
        for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
          const dim = q >= 0 && q < N && !out[q] && shaded(q);
          if (q < 0 || q >= N || out[q] || (far(q) > 95 && !dim)) continue;
          if (!dim && Math.hypot(d[q * 4] - d[p * 4], d[q * 4 + 1] - d[p * 4 + 1], d[q * 4 + 2] - d[p * 4 + 2]) > 20) continue;
          out[q] = 1; queue.push(q);
        }
      }
    }
    // เก็บก้อนใหญ่และก้อนที่ใหญ่พอ ๆ กัน เศษเล็กทิ้ง
    const id = new Int32Array(N), size = [0];
    for (let s = 0; s < N; s++) {
      if (out[s] || id[s]) continue;
      const me = size.length, q = [s]; id[s] = me;
      for (let n = 0; n < q.length; n++) { const p = q[n], x = p % W; for (const r of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (r >= 0 && r < N && !out[r] && !id[r]) { id[r] = me; q.push(r); } }
      size.push(q.length);
    }
    const top = Math.max(...size), keep = size.map((n) => n > top * 0.12);
    let [x0, y0, x1, y1, area] = [W, H, 0, 0, 0];
    for (let p = 0; p < N; p++) if (id[p] && keep[id[p]]) { const x = p % W, y = (p - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); area++; }
    if (area < N * 0.03 || area > N * 0.92) return null;
    // ขอบนุ่ม: หดเข้าเล็กน้อยเพื่อตัดสีพื้นหลังที่ติดมา
    const mask = canvas(W, H), mg = mask.getContext('2d'), md = mg.createImageData(W, H);
    for (let p = 0; p < N; p++) md.data[p * 4 + 3] = id[p] && keep[id[p]] ? 255 : 0;
    mg.putImageData(md, 0, 0);
    const soft = canvas(W, H), sg = soft.getContext('2d', { willReadFrequently: true });
    // เบลอแล้วตัดกลาง ลบรอยหยักและอุดรอยแหว่งเล็ก
    const even = canvas(W, H), eg = even.getContext('2d', { willReadFrequently: true });
    eg.filter = `blur(${(Math.max(W, H) / 130).toFixed(1)}px)`; eg.drawImage(mask, 0, 0);
    const ed = eg.getImageData(0, 0, W, H);
    for (let p = 0; p < N; p++) ed.data[p * 4 + 3] = ed.data[p * 4 + 3] > 122 ? 255 : 0;
    eg.putImageData(ed, 0, 0);
    sg.filter = 'blur(1.4px)'; sg.drawImage(even, 0, 0);
    const a = sg.getImageData(0, 0, W, H).data;
    for (let p = 0; p < N; p++) d[p * 4 + 3] = Math.min(d[p * 4 + 3], Math.max(0, Math.min(255, (a[p * 4 + 3] - 120) * 2.4)));
    g.putImageData(pic, 0, 0);
    const cut = canvas(x1 - x0 + 1, y1 - y0 + 1);
    cut.getContext('2d').drawImage(c, -x0, -y0);
    return cut;
  }

  // เอียงภาพ เก็บไว้ใช้ซ้ำเพราะหน้าแก้ไขวาดบ่อย
  const kept = new WeakMap();
  function tilt(im, deg) {
    if (!deg) return im;
    const mine = kept.get(im) || kept.set(im, {}).get(im);
    if (!mine[deg]) {
      const r = deg * Math.PI / 180, s = Math.abs(Math.sin(r)), o = Math.abs(Math.cos(r)), c = canvas(im.width * o + im.height * s, im.width * s + im.height * o), g = c.getContext('2d');
      g.translate(c.width / 2, c.height / 2); g.rotate(r); g.drawImage(im, -im.width / 2, -im.height / 2);
      mine[deg] = c;
    }
    return mine[deg];
  }
  // ขอบขวาของสินค้าที่ความสูงหนึ่ง (0-1) ใช้วางปลายนิ้วให้แตะพอดี
  const sides = new WeakMap();
  function edge(im, at) {
    const mine = sides.get(im) || sides.set(im, {}).get(im);
    if (mine[at] === undefined) {
      const c = canvas(200, 200), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0, 200, 200);
      const d = g.getImageData(0, Math.round(at * 199), 200, 1).data;
      let x = 199; while (x > 0 && d[x * 4 + 3] < 128) x--;
      mine[at] = x ? (x + 1) / 200 : 1;
    }
    return mine[at];
  }
  // โลโก้สีอ่อนล้วนต้องอยู่บนพื้นเข้ม
  const tones = new WeakMap();
  function isLight(im) {
    if (!tones.has(im)) {
      const c = canvas(48, 48), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0, 48, 48);
      const d = g.getImageData(0, 0, 48, 48).data;
      let n = 0, sum = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { n++; sum += Math.min(d[i], d[i + 1], d[i + 2]); }
      tones.set(im, Boolean(n) && n < 48 * 48 * 0.97 && sum / n > 205);
    }
    return tones.get(im);
  }
  // โลโก้ที่มากับพื้นสี่เหลี่ยมสีเดียว: เอาพื้นออกให้เหลือเฉพาะตัวโลโก้ พื้นไม่เรียบคืนภาพเดิม
  function logo(im) {
    const k = Math.min(1, 500 / Math.max(im.width, im.height)), c = canvas(im.width * k, im.height * k), W = c.width, H = c.height, g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, W, H);
    const pic = g.getImageData(0, 0, W, H), d = pic.data, N = W * H, edge = [];
    for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x);
    for (let y = 1; y < H - 1; y++) edge.push(y * W, y * W + W - 1);
    const solid = edge.filter((p) => d[p * 4 + 3] > 200);
    if (solid.length < edge.length * 0.7) return im; // โปร่งใสอยู่แล้ว
    const mid = [0, 1, 2].map((i) => solid.map((p) => d[p * 4 + i]).sort((a, b) => a - b)[solid.length >> 1]);
    const far = (p) => Math.hypot(d[p * 4] - mid[0], d[p * 4 + 1] - mid[1], d[p * 4 + 2] - mid[2]);
    if (solid.filter((p) => far(p) < 80).length < solid.length * 0.9) return im;
    let [x0, y0, x1, y1, area] = [W, H, 0, 0, 0];
    for (let p = 0; p < N; p++) {
      const a = Math.min(d[p * 4 + 3] / 255, Math.max(0, Math.min(1, (far(p) - 70) / 90)));
      if (a > 0.02) for (let i = 0; i < 3; i++) d[p * 4 + i] = Math.max(0, Math.min(255, (d[p * 4 + i] - (1 - a) * mid[i]) / a));
      d[p * 4 + 3] = a * 255;
      if (a > 0.5) { const x = p % W, y = (p - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); area++; }
    }
    if (area < N * 0.01 || area > N * 0.7) return im;
    g.putImageData(pic, 0, 0);
    const cut = canvas(x1 - x0 + 5, y1 - y0 + 5);
    cut.getContext('2d').drawImage(c, 2 - x0, 2 - y0);
    return cut;
  }
  // สีเฉลี่ยของโลโก้ที่พื้นโปร่งใส คืน '' ถ้าเป็นภาพเต็มกรอบ
  const inks = new WeakMap();
  function tone(im) {
    if (!inks.has(im)) {
      const c = canvas(48, 48), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0, 48, 48);
      const d = g.getImageData(0, 0, 48, 48).data, sum = [0, 0, 0];
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { n++; sum.forEach((_, j) => { sum[j] += d[i + j]; }); }
      inks.set(im, n && n < 48 * 48 * 0.97 ? `#${sum.map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('')}` : '');
    }
    return inks.get(im);
  }
  // หาที่ว่างจริงของภาพ เพื่อวางข้อความไม่ทับตัวแบบ: 'top' 'left' หรือ 'right'
  const calms = new WeakMap();
  function calm(im) {
    if (!calms.has(im)) {
      const W = 40, H = 50, c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data, at = (x, y) => (y * W + x) * 4;
      const busy = (x0, y0, x1, y1) => {
        let n = 0, sum = 0;
        for (let y = Math.floor(y0 * H); y < y1 * H - 1; y++) for (let x = Math.floor(x0 * W); x < x1 * W - 1; x++) { const p = at(x, y); n++; for (const q of [p + 4, p + W * 4]) sum += Math.min(90, Math.hypot(d[p] - d[q], d[p + 1] - d[q + 1], d[p + 2] - d[q + 2])); }
        return sum / n;
      };
      const top = busy(0.06, 0.03, 0.94, 0.38), left = busy(0.02, 0.05, 0.48, 0.95), right = busy(0.52, 0.05, 0.98, 0.95), side = Math.min(left, right);
      calms.set(im, side < top * 0.7 && side < 9 ? (left <= right ? 'left' : 'right') : 'top');
    }
    return calms.get(im);
  }
  // จุดที่มีรายละเอียดมากที่สุดของภาพ ใช้เป็นกลางเวลาครอป
  function focus(im) {
    const W = 40, H = 50, c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    let n = 0, sx = 0, sy = 0;
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const p = (y * W + x) * 4, e = Math.hypot(d[p] - d[p + 4], d[p + 1] - d[p + 5], d[p + 2] - d[p + 6]) + Math.hypot(d[p] - d[p + W * 4], d[p + 1] - d[p + W * 4 + 1], d[p + 2] - d[p + W * 4 + 2]), w = e > 30 ? e : 0; n += w; sx += w * x; sy += w * y; }
    return n ? { x: sx / n / W, y: sy / n / H } : null;
  }
  window.Cutout = { focus, calm, logo, tone, from, tilt, edge, isLight };
})();
