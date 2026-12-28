// ธีมสีของแบรนด์: วัดสีจริงจากไฟล์แผนและภาพโลโก้ที่ค้นเจอ แล้วให้ AI เลือกว่าสีไหนเป็นของแบรนด์
// AI เลือกได้เฉพาะสีที่วัดได้จากภาพ จึงไม่มีสีที่เดาขึ้นมาเอง
// สีและโลโก้เก็บเป็นคลังกลางตามชื่อแบรนด์ แบรนด์ที่มีแล้วจะไม่ถูกค้นซ้ำ ไม่เสียโควตา SerpApi
(() => {
  const KEY = 'mcis_brand_library_v1';
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const read = (k = KEY) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };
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
  // ตัวหนังสือบนภาพเป็นตัวใหญ่ จึงใช้เกณฑ์ตัวใหญ่ พื้นแดงหรือส้มสดจะได้ตัวขาวตามที่แบรนด์ใช้จริง
  const readable = (bg, want) => (want && contrast(bg, want) >= 3.2 ? want : contrast(bg, '#ffffff') >= 3.2 ? '#ffffff' : '#1a1a1a');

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

  const RULES = 2; // เพิ่มเมื่อวิธีเลือกสีเปลี่ยน สีที่ระบบเคยเลือกด้วยวิธีเก่าจะถูกหาใหม่หนึ่งครั้ง
  let lib = read(), saveFailed = false;
  // ย้ายสีที่เคยเก็บแยกตามพื้นที่ทำงานเข้าคลังกลาง
  const OLD = window.brandKey('mcis_brand_themes_v1');
  if (localStorage.getItem(OLD)) {
    Object.entries(read(OLD)).forEach(([k, t]) => { if (!lib[k]) lib[k] = { name: k, ...t }; });
    if (write()) localStorage.removeItem(OLD);
  }
  window.addEventListener('storage', (e) => { if (e.key === KEY) { lib = read(); drawLibrary(); } });
  function write() { try { localStorage.setItem(KEY, JSON.stringify(lib)); saveFailed = false; } catch { saveFailed = true; } return !saveFailed; }
  // บันทึกแล้วบอกหน้าอื่น เพื่อเปลี่ยนสีและโลโก้ของงานที่ทำเสร็จแล้วตาม
  function save(name, patch) {
    const before = get(name);
    lib = { ...read(), ...(saveFailed ? lib : {}) };
    lib[norm(name)] = { ...lib[norm(name)], name, miss: '', ...patch };
    write();
    window.dispatchEvent(new CustomEvent('brandtheme', { detail: { name, before, after: get(name) } }));
    drawLibrary();
    return get(name);
  }
  const small = (im, png) => {
    const k = Math.min(1, 320 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const a = c.toDataURL('image/png');
    return png || a.length < 60000 ? a : c.toDataURL('image/jpeg', 0.9);
  };

  // สีที่ผู้ใช้ตั้งไว้เองมาก่อนเสมอ
  const profile = (name, has) => window.Brands.all().find((b) => has(b) && same(b.name, name)) || (isActive(name) && has(window.Brands.active()) ? window.Brands.active() : null);
  function get(name) {
    const t = lib[norm(name)], colors = profile(name, (b) => b.colors?.length === 3), mark = profile(name, (b) => b.logo);
    if (!colors && !t?.colors) return null;
    const logo = mark ? { logo: mark.logo, useLogo: true, ownLogo: true } : { logo: t?.logo || '', useLogo: Boolean(t?.logo && t.useLogo) };
    return colors ? { ...logo, colors: colors.colors, font: colors.fontFace || '', from: `จากหน้าแบรนด์ ${colors.name}`, fixed: true } : { ...t, ...logo };
  }
  // รูปสินค้าจริงที่ตัดพื้นหลังแล้ว ใช้กับทุกงานของแบรนด์
  const products = (name) => lib[norm(name)]?.products || [];
  const MAX = 4;
  async function addProducts(name, files) {
    const got = [];
    let bad = 0;
    for (const file of [...files].slice(0, MAX)) {
      const url = URL.createObjectURL(file);
      try { const c = window.Cutout.from(await window.Refs.decode(url)); if (c) got.push(c.toDataURL('image/webp', 0.86)); else bad++; } catch { bad++; } finally { URL.revokeObjectURL(url); }
    }
    const full = products(name).length + got.length > MAX;
    if (got.length) save(name, { products: [...got, ...products(name)].slice(0, MAX) });
    return [got.length && `เพิ่มรูปสินค้า ${got.length} รูปแล้ว งานของ ${name} ที่ทำต่อจากนี้จะมีแบบที่ใช้รูปนี้ด้วย`, full && `เก็บได้ ${MAX} รูป จึงเก็บรูปล่าสุดไว้`, bad && `ตัดพื้นหลังไม่ได้ ${bad} รูป ใช้รูปที่พื้นหลังสีเดียวและเห็นสินค้าทั้งชิ้น หรือ PNG พื้นใส`].filter(Boolean).join(' ');
  }
  // มีสีที่เชื่อได้แล้ว: ตั้งเอง อัปโหลดโลโก้เอง หรือเลือกด้วยวิธีล่าสุด
  const known = (name) => { const t = get(name); return Boolean(t && (t.fixed || t.uploaded || t.from === 'ตั้งเอง' || t.rules === RULES)); };
  const missed = (name) => lib[norm(name)]?.miss || '';

  // ให้ AI ตัดสินว่าภาพไหนเป็นของแบรนด์ แล้วเลือกสีจากที่วัดได้
  async function judge(name, about, images, fileColors) {
    const shots = images.map((p) => ({ ...p, colors: colorsOf(p.im) })).filter((p) => p.colors.length);
    if (!shots.length && !fileColors.length) return null;
    const d = await window.studioAI({
      step: 'brand_theme', brand: name, topic: about.slice(0, 1500), fileColors: fileColors.join(' '), count: shots.length,
      palettes: shots.map((p, i) => `ภาพ ${i + 1} (${p.by}): ${p.colors.map((c) => `${c.hex} ${Math.round(c.share * 100)}%`).join(', ')}`).join('\n'),
      refs: shots.length ? [window.Refs.sheet(shots)] : []
    });
    const pool = [...new Set([...shots.flatMap((p) => p.colors.map((c) => c.hex)), ...fileColors])];
    const snap = (h, from = pool) => (/^#[0-9a-f]{6}$/i.test(h) ? from.reduce((a, b) => (far(b, h) < far(a, h) ? b : a)) : null);
    const logo = shots[Number(d.logo) - 1];
    // สีหลักต้องมีอยู่ในโลโก้ที่เลือก สีของสินค้าในภาพอื่นจึงแทรกเข้ามาไม่ได้
    const mine = logo ? logo.colors.map((c) => c.hex) : pool, main = logo?.colors.find((c) => vivid(c.hex) > 50)?.hex;
    let bg = d.found === 'yes' && snap(d.bg, mine);
    if (bg && main && far(bg, d.bg) > 90) bg = main; // AI ตอบสีที่ไม่มีในโลโก้ ใช้สีสดที่กินพื้นที่มากสุดในโลโก้แทน
    if (!bg) return null;
    let accent = snap(d.accent, mine);
    if (!accent || far(accent, bg) < 60) accent = mix(bg, readable(bg), 0.72); // แบรนด์สีเดียว ใช้เฉดของสีเดิมเป็นสีเน้น
    return { colors: [bg, accent, readable(bg, /^#[0-9a-f]{6}$/i.test(d.ink) ? d.ink : '')], why: d.why, from: logo ? (logo.url ? 'จากภาพที่ค้นเจอ' : 'จากภาพในไฟล์') : 'จากสีในไฟล์', logo: logo ? small(logo.im) : '', useLogo: false, url: logo?.url || '', rules: RULES };
  }
  // ดูจากโลโก้ที่อัปโหลดไว้และภาพในไฟล์ก่อน ไม่พอค่อยค้นเว็บ (เสีย SerpApi 1 ครั้ง)
  async function find({ name, query, about = '' }, file, again) {
    if (!again) {
      const mark = profile(name, (b) => b.logo)?.logo, images = [...file.images];
      if (mark) { const im = await window.Refs.decode(mark).catch(() => null); if (im) images.unshift({ im, by: 'โลโก้ที่อัปโหลดไว้', url: '' }); }
      const t = images.length ? await judge(name, about, images, file.colors) : null;
      if (t?.logo) return save(name, t);
    }
    let web = [], note = '';
    try { web = (await window.Refs.search([query || `${name} logo`], 1, { only: 'google' })).photos; } catch (e) { note = e.message; }
    const opened = (await Promise.allSettled(web.slice(0, 10).map(async (p) => ({ ...p, im: await window.Refs.decode(await window.Refs.load(p.src)) })))).filter((x) => x.status === 'fulfilled').map((x) => x.value);
    const t = await judge(name, about, [...file.images, ...opened], file.colors);
    if (t) {
      const old = lib[norm(name)]; // โลโก้ที่อัปโหลดเองไม่ถูกทับด้วยภาพที่ค้นเจอ
      return save(name, old?.uploaded ? { ...t, logo: old.logo, useLogo: old.useLogo } : t);
    }
    if (note) throw new Error(note);
    if (!get(name)) save(name, { miss: 'ค้นแล้วไม่พบภาพที่แน่ใจว่าเป็นของแบรนด์นี้' }); // จำไว้ ครั้งหน้าไม่ค้นซ้ำเอง
    throw new Error('ไม่พบภาพที่แน่ใจว่าเป็นของแบรนด์นี้');
  }

  // เปลี่ยนสีและโลโก้ให้แบบที่ทำเสร็จแล้ว ยกเว้นแบบที่ผู้ใช้แก้เอง ไม่ต้องสร้างภาพใหม่
  const markOf = (t) => (t?.useLogo ? t.logo : '');
  function apply(variations, before, after) {
    variations.forEach((v, n) => {
      const i = v.slot ?? n;
      // made = สีที่ระบบใส่ให้ตอนออกแบบ รวมงานที่ทำไว้ก่อนรู้สีแบรนด์
      if ([v.made, before && palette(before.colors, i).join()].includes(v.colors.join())) { v.colors = palette(after.colors, i); v.made = v.colors.join(); }
      if ((v.logo || '') === markOf(before)) v.logo = markOf(after);
    });
  }

  // ชื่อแบรนด์ที่ระบบรู้จักและมีอยู่ในข้อความ ใช้เมื่อ AI ไม่ได้บอกชื่อแบรนด์
  const nameIn = (text) => { const t = norm(text); return [...window.Brands.all().filter((b) => b.name !== 'แบรนด์ของฉัน'), ...Object.values(lib)].map((x) => x.name).filter((n) => norm(n).length >= 3 && t.includes(norm(n))).sort((a, b) => b.length - a.length)[0] || ''; };

  // แถวสีและโลโก้ ใช้ทั้งในหน้าทำให้ทั้งไฟล์และหน้าแบรนด์ลูกค้า
  function row(name, { note = '', find: canFind = false, busy = false, drop = false } = {}) {
    const t = get(name), miss = note || missed(name);
    const text = t ? `${esc(t.from)}${/^https?:/.test(t.url || '') ? ` <a href="${esc(t.url)}" target="_blank" rel="noopener">ดูที่มา</a>` : ''}${t.why ? ` ${esc(t.why)}` : ''}${note ? `<br>หาใหม่ไม่สำเร็จ: ${esc(note)}` : ''}${saveFailed ? '<br>เบราว์เซอร์เก็บข้อมูลเต็ม สีนี้จะหายเมื่อปิดหน้า' : ''}` : miss ? `ยังหาสีไม่ได้: ${esc(miss)} ระบบจะให้ AI เลือกสีตามเนื้อหา` : 'รอหาสี';
    return `<div class="card ap-theme" data-brand="${esc(name)}">${t?.logo ? `<img src="${esc(t.logo)}" alt="โลโก้ของ ${esc(name)}">` : ''}<div><b>${esc(name)}</b><p class="panel-note">${text}</p>
      <div class="rf-row">${t?.logo && !t.ownLogo ? `<label class="ap-check"><input type="checkbox" data-use ${t.useLogo ? 'checked' : ''}> ใส่โลโก้นี้บนภาพ</label>` : ''}${!t?.ownLogo ? `<label class="link-btn rf-up">${t?.logo ? 'เปลี่ยนโลโก้' : 'อัปโหลดโลโก้'}<input type="file" accept="image/png,image/jpeg,image/webp" data-logo></label>` : ''}</div>
      <div class="rf-row ap-goods">${products(name).map((p, i) => `<button type="button" data-goods="${i}" title="ลบรูปสินค้านี้" aria-label="ลบรูปสินค้า ${i + 1}"><img src="${esc(p)}" alt=""></button>`).join('')}<label class="link-btn rf-up">${products(name).length ? 'เพิ่มรูปสินค้า' : 'ใส่รูปสินค้าจริง ระบบตัดพื้นหลังให้'}<input type="file" multiple accept="image/png,image/jpeg,image/webp" data-add-goods></label>${products(name).length ? '' : '<span class="panel-note">ไม่ต้องใส่ก็ได้ ระบบสร้างสินค้าในภาพให้เอง</span>'}</div></div>
      <div class="rf-row">${t ? ['พื้น', 'เน้น', 'ตัวหนังสือ'].map((n, k) => `<label>${n}<input type="color" data-k="${k}" value="${t.colors[k]}" ${t.fixed ? 'disabled' : ''}></label>`).join('') : ''}
      ${t?.fixed ? '<a class="btn-line" href="#brands">แก้ที่หน้าแบรนด์</a>' : `${t ? '' : '<button type="button" class="btn-line" data-own>ตั้งสีเอง</button>'}${canFind ? `<button type="button" class="btn-line" data-find title="ใช้ SerpApi 1 ครั้ง" ${busy ? 'disabled' : ''}>ค้นใหม่</button>` : ''}`}${drop ? '<button type="button" class="link-btn danger" data-drop>ลบ</button>' : ''}</div></div>`;
  }
  // จัดการการแก้ในแถว คืนข้อความเมื่อมีเรื่องต้องบอก
  async function edit(e) {
    const el = e.target.closest('[data-brand]'), name = el?.dataset.brand;
    if (!name) return '';
    if (e.type === 'change') {
      if ('addGoods' in e.target.dataset) return await addProducts(name, e.target.files) + (saveFailed ? ' เบราว์เซอร์เก็บข้อมูลเต็ม รูปนี้จะหายเมื่อปิดหน้า' : '');
      if (e.target.dataset.k) { const colors = [...get(name).colors]; colors[e.target.dataset.k] = e.target.value; save(name, { colors, from: 'ตั้งเอง', why: '' }); }
      else if ('use' in e.target.dataset) save(name, { useLogo: e.target.checked });
      else if (e.target.files?.[0]) {
        const url = URL.createObjectURL(e.target.files[0]);
        try {
          const im = await window.Refs.decode(url), old = lib[norm(name)];
          save(name, { logo: small(im, true), useLogo: true, uploaded: true, url: '' });
          // วัดสีจากโลโก้จริงให้เลย ถ้าผู้ใช้ยังไม่ได้ตั้งสีเอง ไม่ใช้ SerpApi
          const t = old?.from === 'ตั้งเอง' ? null : await judge(name, '', [{ im, by: 'โลโก้ที่อัปโหลด', url: '' }], []).catch(() => null);
          if (t) save(name, { colors: t.colors, why: t.why, from: 'จากโลโก้ที่อัปโหลด', rules: RULES });
        } catch { return 'เปิดไฟล์โลโก้ไม่ได้ ลองใช้ PNG หรือ JPG'; } finally { URL.revokeObjectURL(url); }
      }
      return saveFailed ? 'เบราว์เซอร์เก็บข้อมูลเต็ม สีและโลโก้นี้จะหายเมื่อปิดหน้า' : 'บันทึกแล้ว';
    }
    const goods = e.target.closest('[data-goods]');
    if (goods && window.confirm('ลบรูปสินค้านี้ออกจากแบรนด์')) save(name, { products: products(name).filter((_, i) => i !== Number(goods.dataset.goods)) });
    if (e.target.closest('[data-own]')) save(name, { colors: ['#16324f', '#f2b035', '#ffffff'], from: 'ตั้งเอง' });
    if (e.target.closest('[data-drop]') && window.confirm(`ลบสีและโลโก้ของ “${name}” ที่จำไว้ ครั้งหน้าระบบจะค้นใหม่และใช้ SerpApi 1 ครั้ง`)) { lib = read(); delete lib[norm(name)]; write(); drawLibrary(); }
    return '';
  }

  // หน้าแบรนด์ลูกค้า: คลังสีและโลโก้ที่จำไว้
  const shelf = document.createElement('section');
  shelf.innerHTML = '<div class="rf-head"><div><h2 class="panel-title">สีและโลโก้ที่จำไว้</h2><p class="panel-note">แบรนด์ในรายการนี้จะไม่ถูกค้นซ้ำ ใช้ร่วมกันทุกพื้นที่ทำงานในเบราว์เซอร์นี้ ถ้าตั้งสีหรือโลโก้ในแบบฟอร์มด้านบน ระบบจะใช้ค่านั้นก่อน</p></div></div><p role="status" class="panel-note"></p><div class="ap-themes"></div>';
  document.getElementById('tab-brands').append(shelf);
  function drawLibrary() {
    const names = Object.values(lib).filter((t) => t.colors || t.products?.length).map((t) => t.name);
    shelf.hidden = !names.length;
    shelf.querySelector('.ap-themes').innerHTML = names.map((n) => row(n, { drop: true })).join('');
  }
  const onShelf = async (e) => { const t = await edit(e); if (t) shelf.querySelector('[role=status]').textContent = t; };
  shelf.onchange = onShelf; shelf.onclick = onShelf;
  window.addEventListener('brandsaved', drawLibrary);
  drawLibrary();

  // รับจากไฟล์สำรองข้อมูล ของที่มีอยู่แล้วไม่ถูกทับ
  function merge(other) {
    lib = read();
    Object.values(other || {}).forEach((t) => {
      const pics = (Array.isArray(t?.products) ? t.products : []).filter((p) => /^data:image\/(webp|png);base64,[\w+/=]+$/.test(p)).slice(0, MAX);
      if (pics.length && typeof t.name === 'string' && !products(t.name).length) lib[norm(t.name)] = { ...lib[norm(t.name)], name: t.name, products: pics };
      const ok = t && typeof t.name === 'string' && Array.isArray(t.colors) && t.colors.length === 3 && t.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c));
      if (ok && !lib[norm(t.name)]?.colors) lib[norm(t.name)] = { ...t, products: products(t.name), logo: /^data:image\/(png|jpeg);base64,/.test(t.logo || '') ? t.logo : '' };
    });
    write(); drawLibrary();
  }

  // ชุดสีของแต่ละแบบ: ใช้สีแบรนด์เดียวกันแต่สลับหน้าที่ แต่ละแบบจึงไม่เหมือนกัน
  function palette([bg, accent, ink], i) {
    const pale = mix(bg, '#ffffff', 0.92), strong = contrast(pale, bg) >= 3 ? bg : accent;
    return [[bg, accent, ink], [pale, strong, readable(pale, mix(bg, '#000000', 0.45))], [accent, bg, readable(accent)]][i % 3];
  }

  window.Themes = { products, get, find, fromFile, palette, isActive, missed, known, nameIn, apply, markOf, row, edit, merge, all: () => lib };
})();
