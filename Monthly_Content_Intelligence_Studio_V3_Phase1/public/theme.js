// ธีมสีของแบรนด์: วัดสีจริงจากไฟล์แผนและภาพโลโก้ที่ค้นเจอ แล้วให้ AI เลือกว่าสีไหนเป็นของแบรนด์
// AI เลือกได้เฉพาะสีที่วัดได้จากภาพ จึงไม่มีสีที่เดาขึ้นมาเอง
(() => {
  const KEY = window.brandKey('mcis_brand_themes_v1');
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  const same = (a, b) => { const x = norm(a), y = norm(b); return Boolean(x && y) && (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)))); };
  const isActive = (name) => { const b = window.Brands.active(); return !name || b.name === 'แบรนด์ของฉัน' || same(b.name, name); };

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const mix = (a, b, k) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k));
  const light = (h) => { const [r, g, b] = rgb(h).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  const vivid = (h) => { const c = rgb(h); return Math.max(...c) - Math.min(...c); };
  const readable = (bg, want) => (want && contrast(bg, want) >= 4.5 ? want : contrast(bg, '#ffffff') >= contrast(bg, '#1a1a1a') ? '#ffffff' : '#1a1a1a');

  // สีเด่นในภาพ: สีที่กินพื้นที่มากที่สุด รวมกับสีสดที่อาจมีพื้นที่น้อย
  function colorsOf(im) {
    const n = 72, c = document.createElement('canvas'), k = n / Math.max(im.width, im.height), bins = new Map();
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let total = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      const id = `${d[i] >> 5}|${d[i + 1] >> 5}|${d[i + 2] >> 5}`, b = bins.get(id) || [0, 0, 0, 0];
      b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; total++;
      bins.set(id, b);
    }
    const all = [...bins.values()].map((b) => ({ hex: hex([b[0] / b[3], b[1] / b[3], b[2] / b[3]]), share: b[3] / total })).filter((x) => x.share >= 0.01).sort((a, b) => b.share - a.share);
    const out = [];
    for (const x of [...all.slice(0, 3), ...all.filter((y) => vivid(y.hex) > 50)]) if (out.length < 6 && !out.some((y) => far(y.hex, x.hex) < 36)) out.push(x);
    return out;
  }

  // สีที่ใช้จริงในสไลด์ และโลโก้ที่ฝังอยู่ในไฟล์
  async function fromFile(file, pageImages = []) {
    const out = { colors: [], images: [] }, ext = file.name.split('.').pop().toLowerCase();
    if ((ext === 'pptx' || ext === 'docx') && window.JSZip) {
      const zip = await window.JSZip.loadAsync(file), count = new Map();
      for (const n of Object.keys(zip.files).filter((x) => /^ppt\/(slides|slideMasters)\/[^/]+\.xml$|^word\/document\.xml$/.test(x)).slice(0, 60)) {
        for (const m of (await zip.file(n).async('string')).matchAll(/srgbClr val="([0-9a-f]{6})"|w:(?:fill|color)(?: w:val)?="([0-9a-f]{6})"/gi)) { const h = `#${(m[1] || m[2]).toLowerCase()}`; count.set(h, (count.get(h) || 0) + 1); }
      }
      out.colors = [...count].filter(([h]) => vivid(h) > 40).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([h]) => h);
      const media = Object.keys(zip.files).filter((x) => /^(ppt|word)\/media\/.+\.(png|jpe?g|webp)$/i.test(x)).slice(0, 6);
      for (const n of media) {
        const blob = await zip.file(n).async('blob');
        if (blob.size < 4e6) out.images.push({ blob, by: 'ในไฟล์แผน' });
      }
    }
    pageImages.slice(0, 2).forEach((p) => out.images.push({ src: `data:image/jpeg;base64,${p}`, by: 'ในไฟล์แผน' }));
    const got = [];
    for (const p of out.images) {
      const url = p.blob ? URL.createObjectURL(p.blob) : p.src;
      try {
        const im = await window.Refs.decode(url);
        const k = Math.min(1, 400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/png');
        got.push({ data, im: await window.Refs.decode(data), by: p.by, url: '' });
      } catch { /* ข้ามภาพที่เปิดไม่ได้ */ }
      if (p.blob) URL.revokeObjectURL(url);
    }
    out.images = got;
    return out;
  }

  const save = (name, theme) => { const all = read(); all[norm(name)] = theme; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* เต็ม: ใช้ได้เฉพาะรอบนี้ */ } mem[norm(name)] = theme; return theme; };
  const mem = read();

  // สีที่ผู้ใช้ตั้งไว้เองมาก่อนเสมอ
  function get(name) {
    const saved = window.Brands.all().find((b) => b.colors?.length === 3 && same(b.name, name)) || (isActive(name) && window.Brands.active().colors?.length === 3 ? window.Brands.active() : null);
    if (saved) return { colors: saved.colors, font: saved.fontFace || '', from: `จากหน้าแบรนด์ ${saved.name}`, fixed: true };
    return mem[norm(name)] || null;
  }

  async function find({ name, query, about = '' }, file) {
    let web = [], note = '';
    try { web = (await window.Refs.search([query || `${name} logo`], 1, { only: 'google' })).photos; } catch (e) { note = e.message; }
    const opened = (await Promise.allSettled(web.slice(0, 10).map(async (p) => { const data = await window.Refs.load(p.src); return { ...p, data, im: await window.Refs.decode(data) }; }))).filter((x) => x.status === 'fulfilled').map((x) => x.value);
    const shots = [...file.images, ...opened].map((p) => ({ ...p, colors: colorsOf(p.im) })).filter((p) => p.colors.length);
    if (!shots.length && !file.colors.length) throw new Error(note || 'ไม่พบโลโก้หรือสีในไฟล์');
    const d = await window.studioAI({
      step: 'brand_theme', brand: name, topic: about.slice(0, 1500), fileColors: file.colors.join(' '), count: shots.length,
      palettes: shots.map((p, i) => `ภาพ ${i + 1} (${p.by}): ${p.colors.map((c) => `${c.hex} ${Math.round(c.share * 100)}%`).join(', ')}`).join('\n'),
      refs: shots.length ? [window.Refs.sheet(shots)] : []
    });
    const pool = [...new Set([...shots.flatMap((p) => p.colors.map((c) => c.hex)), ...file.colors])];
    const snap = (h) => (/^#[0-9a-f]{6}$/i.test(h) ? pool.reduce((a, b) => (far(b, h) < far(a, h) ? b : a)) : null);
    const bg = d.found === 'yes' && snap(d.bg);
    if (!bg) throw new Error(note || 'ไม่พบภาพที่แน่ใจว่าเป็นของแบรนด์นี้');
    let accent = snap(d.accent);
    if (!accent || far(accent, bg) < 60) accent = mix(bg, readable(bg), 0.72); // แบรนด์สีเดียว ใช้เฉดของสีเดิมเป็นสีเน้น
    const logo = shots[Number(d.logo) - 1];
    return save(name, { colors: [bg, accent, readable(bg, /^#[0-9a-f]{6}$/i.test(d.ink) ? d.ink : '')], why: d.why, from: logo ? (logo.url ? 'จากภาพที่ค้นเจอ' : 'จากภาพในไฟล์') : 'จากสีในไฟล์', logo: logo && logo.data.length < 90000 ? logo.data : '', url: logo?.url || '', by: logo?.by || '' });
  }

  // ชุดสีของแต่ละแบบ: ใช้สีแบรนด์เดียวกันแต่สลับหน้าที่ แต่ละแบบจึงไม่เหมือนกัน
  function palette([bg, accent, ink], i) {
    const pale = mix(bg, '#ffffff', 0.92), strong = contrast(pale, bg) >= 3 ? bg : accent;
    return [[bg, accent, ink], [pale, strong, readable(pale, mix(bg, '#000000', 0.45))], [accent, bg, readable(accent)]][i % 3];
  }

  window.Themes = { get, find, fromFile, palette, isActive, readable, set: (name, colors) => save(name, { colors, from: 'ตั้งเอง' }) };
})();
