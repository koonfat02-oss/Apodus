// Mockup: Art Director Layer -> สร้างพร้อมกัน 3 แบบไม่ซ้ำเดิม -> เปรียบเทียบ/เลือก -> แก้ไข/ลากวาง -> Export PDF/PPTX
(() => {
  const css = 'width:100%;box-sizing:border-box;padding:8px;border:1px solid #cbd5e1;border-radius:8px;font:inherit';
  const btn = 'padding:9px 14px;border:0;border-radius:8px;background:#7c3aed;color:#fff;cursor:pointer;font-weight:600';
  const btnSoft = 'padding:7px 11px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;cursor:pointer;font:inherit;font-size:13px';
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const STYLES = {
    'Auto (ให้ AI เลือกสไตล์ที่เหมาะที่สุด)': ['#104538', '#d4af37', '#ffffff'],
    'High-Contrast Promo (โทนเข้มตัดทอง)': ['#4a0e17', '#f0c75e', '#ffffff'],
    'Emerald Luxury (เขียวมรกต-ทอง)': ['#0d4234', '#d4af37', '#ffffff'],
    'Midnight Sapphire (น้ำเงินเข้ม-ทอง)': ['#0f2342', '#e0b84f', '#ffffff'],
    'Clean Luxury (ครีม-แชมเปญ)': ['#f6efe4', '#b88a2e', '#1f1a14'],
    'Warm / Lifestyle': ['#f4e5d3', '#b5651d', '#4a2c14'],
    'Bold / High-Contrast': ['#b91c1c', '#facc15', '#ffffff'],
    'Tech / Futuristic': ['#07122b', '#00e5ff', '#ffffff'],
    Custom: ['#ffffff', '#0f7c8c', '#111111']
  };
  const RATIOS = { '1:1': 1080, '4:5': 1350, '9:16': 1920, '16:9': 608 };
  const LAYOUTS = [
    'Auto (ให้ AI ออกแบบไม่ซ้ำเดิม)',
    'Smartphone Map Collage',
    'High-Contrast Coupon Promo',
    'Split Showcase',
    'Big Typography Editorial',
    'Minimal Showcase',
    'Close-Up Macro / Lifestyle'
  ];

  const HISTORY_KEY = 'studio_mockup_recent_styles_v1';
  const getHistory = () => { try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; } };
  const pushHistory = (entry) => {
    const next = [...getHistory(), { layout_type: entry.layout_type, color_palette: entry.color_palette, visual_hook: entry.visual_hook }].slice(-5);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
  };

  // แยกชื่อแบรนด์จริงออกจากรหัสแคมเปญ เช่น "bling (JAN) 2026" -> "bling"
  const cleanBrandName = (raw) => String(raw || '')
    .replace(/\.(pptx|pdf|csv|txt|md)$/i, '')
    .replace(/\s*-\s*communication.*$/i, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\b20\d{2}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const open = document.createElement('button');
  open.textContent = '🖼 Mockup';
  open.style.cssText = `${btn};position:fixed;left:190px;bottom:12px;z-index:9999`;

  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(1040px,95vw);max-height:92vh;border:0;border-radius:14px;padding:20px;background:#fff;color:#0f172a;overflow:auto';
  const input = (n, ph) => `<input data-f="${n}" placeholder="${ph}" style="${css}">`;
  const select = (n, label, list) => `<label style="display:grid;gap:4px"><span>${label}</span><select data-f="${n}" style="${css}">${list.map((v) => `<option>${v}</option>`).join('')}</select></label>`;
  const file = (n, label, multi) => `<label style="display:inline-flex;gap:6px;align-items:center">${label} <input type="file" accept="image/png,image/jpeg" data-file="${n}" ${multi ? 'multiple' : ''}></label>`;

  box.innerHTML = `<button data-close style="float:right;${btn}">ปิด</button>
    <h2 style="margin-top:0">Mockup Studio (AI Art Director · 3 แบบไม่ซ้ำเดิม)</h2>
    <div style="display:grid;gap:10px">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">
        ${input('product', 'หัวข้อ / สินค้าที่ต้องการทำภาพ')}
        ${input('displayBrand', 'ชื่อแบรนด์ที่แสดงบนรูป (เช่น bling)')}
        ${input('campaignInternal', 'ชื่อแคมเปญภายใน (ไม่แสดงบนรูป)')}
        ${input('goal', 'วัตถุประสงค์ (เช่น Awareness / Conversion)')}
        ${input('customer', 'กลุ่มลูกค้า')}
        ${input('price', 'ราคา (ถ้ามี)')}
      </div>
      <textarea data-f="need" rows="2" placeholder="รายละเอียด / เนื้อหาโพสต์" style="${css}"></textarea>
      <textarea data-f="benefits" rows="3" placeholder="จุดเด่น / สิทธิประโยชน์ที่ต้องขึ้นรูป (แยก 1 บรรทัดต่อ 1 ข้อ เช่น&#10;ดอกเบี้ยเริ่มต้น 0.8%&#10;ตั๋วนาน 2 เดือน&#10;ได้คะแนนสะสมเพิ่ม)" style="${css}"></textarea>
      ${input('cta', 'ข้อความปุ่ม CTA (เว้นว่างไว้ถ้าไม่ต้องการปุ่มบนรูป)')}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px">
        ${select('concept', 'สไตล์ / Concept', Object.keys(STYLES))}
        ${select('layout', 'โครงสร้าง / Layout', LAYOUTS)}
        ${select('ratio', 'สัดส่วนภาพ', Object.keys(RATIOS))}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">
        <label>สี พื้นหลัง / เน้น / ตัวอักษร <input type="color" data-c="0"> <input type="color" data-c="1"> <input type="color" data-c="2"></label>
        <label>อัปโหลดฟอนต์เอง (.ttf/.otf/.woff2) <input type="file" accept=".ttf,.otf,.woff2" data-custom-font></label>
        <label>ฟอนต์ Canvas: <select data-f="fontFace" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px"><option value="Prompt">Prompt</option><option value="Kanit">Kanit</option><option value="IBM Plex Sans Thai">IBM Plex Sans Thai</option><option value="Noto Sans Thai">Noto Sans Thai</option><option value="Anuphan">Anuphan</option></select></label>
        <label>เอฟเฟกต์ข้อความ Canvas: <select data-f="textEffect" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px"><option value="shadow">เงา (Drop Shadow)</option><option value="stroke">ขอบตัดสี (Outline)</option><option value="gradient">ไล่สีทอง (Gradient)</option><option value="glow">เรืองแสง (Glow)</option><option value="none">ไม่มี</option></select></label>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:12px">
        ${file('product', 'รูปสินค้า', true)}
        ${file('bg', 'ภาพพื้นหลัง')}
        ${file('logo', 'โลโก้')}
        ${file('ref', 'Reference ของคุณ (เลือกได้หลายรูป)', true)}
      </div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:8px">
        ${input('query', 'คำค้น Ref ภาษาอังกฤษ คั่นด้วย , เช่น gold bar close up, jewelry storefront')}
        <button type="button" data-search style="${btn}">หา Reference จากเน็ต</button>
      </div>
      <div data-mine></div>
      <div data-web></div>
      <div data-fonts style="font-size:13px;color:#334155"></div>
      <details><summary>ลิงก์ค้นหา Reference เพิ่มเติม (Google Images / Pinterest / Behance)</summary><div data-refs>สร้าง Mockup ก่อน แล้วลิงก์จะขึ้น</div></details>

      <div style="padding:10px 12px;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:10px;display:flex;flex-wrap:wrap;gap:12px;align-items:center">
        <label><input type="radio" name="genMode" value="clean2step" checked> <b>แนะนำ: โหมด 2 สเต็ป</b> (AI เจนพื้นหลังเปล่า -> Canvas วางข้อความไทยคมกริบ 100%)</label>
        <label><input type="radio" name="genMode" value="ready3"> ให้ AI เจนข้อความลงรูปตรง ๆ (ต้องใช้โมเดลที่รองรับภาษาไทยสูง)</label>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button data-make style="${btn}">✨ สร้าง Mockup 3 แบบ</button>
        <button data-toggle-canvas type="button" style="${btnSoft}">สลับดูโหมด Canvas ลากวางเอง</button>
      </div>

      <p role="status" data-status style="margin:4px 0;font-weight:600;color:#6d28d9"></p>

      <div data-grid style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px"></div>

      <div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:4px">
        ${input('edit', 'สั่งแก้เพิ่มเติม เช่น เปลี่ยนโทนสีเป็นเขียวมรกต, ย้ายมุมกล้อง, เพิ่มมิติแสง')}
        <button data-fix style="${btn}">ให้ AI ออกแบบใหม่</button>
      </div>

      <div data-canvas-wrap hidden>
        <p style="font-size:13px;color:#475569;margin:4px 0">ลากข้อความหรือรูปบน Canvas เพื่อจัดตำแหน่งเองได้</p>
        <canvas width="1080" height="1080" style="max-width:100%;max-height:70vh;margin:auto;display:block;border:1px solid #cbd5e1;border-radius:8px;touch-action:none"></canvas>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button data-download type="button" style="${btnSoft}">ดาวน์โหลดรูปที่เลือก (PNG)</button>
        <button data-pptx type="button" style="${btn}">Export PPTX</button>
        <button data-pdf type="button" style="${btn}">Export PDF</button>
      </div>
    </div>`;

  document.body.append(open, box);
  const $ = (q) => box.querySelector(q);
  const f = (n) => $(`[data-f="${n}"]`)?.value || '';
  const say = (t) => { $('[data-status]').textContent = t; };
  const canvas = $('canvas');
  const g = canvas.getContext('2d');
  const files = {};
  let colors = [...STYLES['Auto (ให้ AI เลือกสไตล์ที่เหมาะที่สุด)']], items = [], drag;
  let variations = [], selectedIdx = 0, aiImage, activeImageDataUrl = '';
  let customFontName = '';

  const syncColors = () => colors.forEach((c, i) => { $(`[data-c="${i}"]`).value = c; });
  syncColors();

  open.onclick = () => box.showModal();
  $('[data-close]').onclick = () => box.close();
  $('[data-toggle-canvas]').onclick = () => {
    const w = $('[data-canvas-wrap]');
    w.hidden = !w.hidden;
    if (!w.hidden) draw();
  };

  $('[data-f="concept"]').onchange = () => { colors = [...STYLES[f('concept')]]; syncColors(); draw(); };
  $('[data-f="fontFace"]').onchange = () => draw();
  $('[data-f="textEffect"]').onchange = () => draw();
  box.querySelectorAll('[data-c]').forEach((el) => { el.oninput = () => { colors[el.dataset.c] = el.value; draw(); }; });

  // โหลดฟอนต์ที่ผู้ใช้อัปโหลดเอง (.ttf / .otf / .woff2)
  $('[data-custom-font]').onchange = async (e) => {
    const fileObj = e.target.files?.[0];
    if (!fileObj) return;
    try {
      const name = 'UserFont_' + Date.now();
      const buf = await fileObj.arrayBuffer();
      const ff = new FontFace(name, buf);
      await ff.load();
      document.fonts.add(ff);
      customFontName = name;
      const sel = $('[data-f="fontFace"]');
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = `ฟอนต์ที่อัปโหลด: ${fileObj.name}`;
      sel.appendChild(opt);
      sel.value = name;
      say(`โหลดฟอนต์ ${fileObj.name} เรียบร้อย`);
      draw();
    } catch { say('โหลดไฟล์ฟอนต์ไม่สำเร็จ'); }
  };

  const read = (fileObj) => new Promise((ok, fail) => {
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => ok(img); img.onerror = fail; img.src = r.result; };
    r.readAsDataURL(fileObj);
  });
  box.querySelectorAll('[data-file]').forEach((el) => {
    el.onchange = async () => {
      try {
        files[el.dataset.file] = await Promise.all([...el.files].slice(0, 8).map(read));
        if (el.dataset.file === 'ref') $('[data-mine]').innerHTML = files.ref.map((im) => thumb(im.src, '', true)).join('');
      } catch { say('เปิดรูปไม่ได้'); }
    };
  });

  const thumb = (src, link, checked) => `<label style="display:inline-block;margin:4px;text-align:center"><img src="${src}" ${link ? 'crossorigin="anonymous"' : ''} data-pic style="width:120px;height:120px;object-fit:cover;border-radius:8px;display:block"><input type="checkbox" data-use ${checked ? 'checked' : ''}> ใช้${link ? ` <a href="${link}" target="_blank" rel="noopener">ที่มา</a> <button type="button" data-url="${link}">คัดลอก</button>` : ''}</label>`;

  const renderFontLinks = (fonts = []) => {
    if (!fonts.length) { $('[data-fonts]').innerHTML = ''; return; }
    $('[data-fonts]').innerHTML = `<b>ฟอนต์ที่ AI แนะนำ (ค้นหาบน Google):</b> ` + fonts.map((name) => {
      const q = encodeURIComponent(`${name} font download`);
      return `<a href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener" style="display:inline-block;margin:2px 4px;padding:3px 8px;border:1px solid #cbd5e1;border-radius:14px;text-decoration:none;color:#334155">${esc(name)}</a>`;
    }).join('');
  };

  $('[data-search]').onclick = async () => {
    const area = $('[data-web]');
    if (!f('query').trim() && !f('product').trim()) return say('กรุณาใส่ชื่อสินค้าหรือหัวข้อก่อน');
    area.textContent = 'กำลังวิเคราะห์คอนเทนต์และค้นภาพ Reference...';
    try {
      const session = (await window.sb.auth.getSession()).data.session;
      if (!f('query').trim()) {
        const words = await window.studioAI({ step: 'mockup', brand: f('displayBrand') || f('product'), topic: `${f('product')} ${f('need')}` });
        $('[data-f="query"]').value = words.search_words || f('product');
        renderFontLinks(words.font_suggestions || []);
      }
      const results = await Promise.all(f('query').split(',').map((w) => w.trim()).filter(Boolean).slice(0, 3).map(async (word) => {
        const r = await fetch(`/api/refs?q=${encodeURIComponent(word)}`, { headers: { Authorization: `Bearer ${session?.access_token}` } });
        const out = await r.json();
        if (!r.ok) throw new Error(out.error);
        return out.photos;
      }));
      const mixed = [];
      for (let n = 0; n < 18; n++) for (const list of results) if (list[n] && !mixed.some((p) => p.url === list[n].url)) mixed.push(list[n]);
      const cards = mixed.slice(0, 18).map((p) => `<span style="display:inline-block">${thumb(p.src, p.url)}<small style="display:block">${esc(p.by)}</small></span>`);
      area.innerHTML = cards.length
        ? `<b>แนะนำ 3 รูปแรก</b><div>${cards.slice(0, 3).join('')}</div><details><summary>ดูเพิ่มเติม</summary>${cards.slice(3).join('')}</details>`
        : `ไม่พบภาพจาก API <a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(f('query') || f('product'))}" target="_blank" rel="noopener">เปิดค้นหา Google Images โดยตรง</a>`;
    } catch (e) {
      area.innerHTML = `${esc(e.message)} — <a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(f('query') || f('product'))}" target="_blank" rel="noopener">เปิดค้นหา Google Images</a>`;
    }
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

  // ยิง /api/image พร้อม Retry อัตโนมัติเมื่อเจอ Error 429 หรือ 503
  async function generateSingleImage(promptText, session) {
    const call = () => fetch('/api/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ prompt: promptText })
    });
    let r = await call();
    for (const wait of [2500, 6000]) {
      if (r.status !== 429 && r.status !== 503) break;
      await new Promise((ok) => setTimeout(ok, wait));
      r = await call();
    }
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(out.error || `สร้างรูปไม่สำเร็จ (${r.status})`);
    return out.image;
  }

  function renderGrid() {
    const grid = $('[data-grid]');
    if (!variations.length) { grid.innerHTML = ''; return; }
    grid.innerHTML = variations.map((v, i) => `
      <div style="border:${i === selectedIdx ? '3px solid #7c3aed' : '1px solid #cbd5e1'};border-radius:12px;padding:10px;background:${i === selectedIdx ? '#faf5ff' : '#fff'};display:grid;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <b>แบบที่ ${i + 1}: ${esc(v.style_name)}</b>
          ${i === selectedIdx ? '<span style="font-size:12px;background:#7c3aed;color:#fff;padding:2px 8px;border-radius:12px">เลือกอยู่</span>' : ''}
        </div>
        <div style="aspect-ratio:1/1;background:#f1f5f9;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center">
          ${v.loading ? '<span style="color:#64748b">กำลังสร้างภาพ...</span>' : v.error ? `<span style="color:#b91c1c;padding:8px;font-size:12px;text-align:center">${esc(v.error)}</span>` : v.image ? `<img src="${v.image}" style="width:100%;height:100%;object-fit:contain">` : '<span style="color:#94a3b8">รอสร้างภาพ</span>'}
        </div>
        <small style="color:#475569"><b>Layout:</b> ${esc(v.layout_type)}<br><b>โทนสี:</b> ${esc(v.color_palette)}<br><b>จุดหยุดนิ้ว:</b> ${esc(v.why_it_stops_scroll)}</small>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <button type="button" data-pick-var="${i}" style="${i === selectedIdx ? btn : btnSoft}" ${v.image ? '' : 'disabled'}>เลือกใช้รูปนี้</button>
          <button type="button" data-regen-var="${i}" style="${btnSoft}" ${v.loading ? 'disabled' : ''}>สร้างใหม่เฉพาะรูปนี้</button>
          <button type="button" data-dl-var="${i}" style="${btnSoft}" ${v.image ? '' : 'disabled'}>PNG</button>
        </div>
      </div>`).join('');

    grid.querySelectorAll('[data-pick-var]').forEach((b) => {
      b.onclick = async () => {
        selectedIdx = Number(b.dataset.pickVar);
        const v = variations[selectedIdx];
        activeImageDataUrl = v.image || '';
        if (v.image) {
          aiImage = await new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = v.image; });
          colors = [v.bg, v.accent, v.ink].map((c, idx) => (/^#[0-9a-f]{6}$/i.test(c) ? c : colors[idx]));
          syncColors();
          if (v.mode === 'clean2step') {
            $('[data-canvas-wrap]').hidden = false;
            buildCleanCanvas(v);
          }
        }
        renderGrid();
      };
    });

    grid.querySelectorAll('[data-dl-var]').forEach((b) => {
      b.onclick = () => {
        const v = variations[Number(b.dataset.dlVar)];
        if (!v?.image) return;
        const a = document.createElement('a');
        a.href = v.image;
        a.download = `mockup-var-${Number(b.dataset.dlVar) + 1}.png`;
        a.click();
      };
    });

    grid.querySelectorAll('[data-regen-var]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.regenVar);
        const v = variations[idx];
        if (!v) return;
        v.loading = true;
        v.error = '';
        renderGrid();
        try {
          const session = (await window.sb.auth.getSession()).data.session;
          const p = v.mode === 'clean2step' ? v.clean_bg_prompt : v.image_prompt;
          v.image = await generateSingleImage(p, session);
          if (idx === selectedIdx) activeImageDataUrl = v.image;
          say(`สร้างแบบที่ ${idx + 1} ใหม่เสร็จแล้ว`);
        } catch (err) {
          v.error = err.message;
        }
        v.loading = false;
        renderGrid();
      };
    });
  }

  // Canvas แบบสะอาด ไม่มีกรอบทองสองชั้น ไม่มีสติกเกอร์แฉก พร้อมรองรับ Text Effects
  const rgba = (hex, a) => {
    const cleanHex = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#111111';
    return `rgba(${[1, 3, 5].map((i) => parseInt(cleanHex.slice(i, i + 2), 16)).join(',')},${a})`;
  };

  function draw() {
    const W = canvas.width, H = canvas.height;
    g.shadowColor = 'transparent';
    g.fillStyle = colors[0];
    g.fillRect(0, 0, W, H);

    const fontName = customFontName || f('fontFace') || 'Prompt';
    const fx = f('textEffect') || 'shadow';

    items.forEach((it) => {
      g.save();
      if (it.img) {
        g.shadowColor = it.fixed ? 'transparent' : 'rgba(0,0,0,.35)';
        g.shadowBlur = it.fixed ? 0 : 28;
        g.shadowOffsetY = it.fixed ? 0 : 12;
        const k = it.cover ? Math.max(it.w / it.img.width, it.h / it.img.height) : Math.min(it.w / it.img.width, it.h / it.img.height);
        const sw = Math.min(it.img.width, it.w / k), sh = Math.min(it.img.height, it.h / k);
        g.drawImage(it.img, (it.img.width - sw) / 2, (it.img.height - sh) / 2, sw, sh, it.x + (it.w - sw * k) / 2, it.y + (it.h - sh * k) / 2, sw * k, sh * k);
        g.restore();
        return;
      }

      if (it.fill) {
        g.fillStyle = it.fill;
        g.beginPath();
        if (g.roundRect) g.roundRect(it.x, it.y, it.w, it.h, 16);
        else g.rect(it.x, it.y, it.w, it.h);
        g.fill();
        g.strokeStyle = rgba(colors[1], 0.85);
        g.lineWidth = 2;
        g.stroke();
      }

      g.font = `${it.bold ? 700 : 400} ${it.size}px "${fontName}", Prompt, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      if (fx === 'shadow' || it.bold) {
        g.shadowColor = 'rgba(0,0,0,0.45)';
        g.shadowBlur = 12;
        g.shadowOffsetY = 5;
      } else if (fx === 'glow') {
        g.shadowColor = colors[1];
        g.shadowBlur = 22;
      }

      if (fx === 'stroke' && !it.fill) {
        g.lineWidth = Math.max(4, it.size * 0.08);
        g.strokeStyle = colors[0];
        g.strokeText(it.text, it.x + it.w / 2, it.y + it.h / 2, it.w);
      }

      if (fx === 'gradient' && it.bold && !it.fill) {
        const grad = g.createLinearGradient(it.x, it.y, it.x, it.y + it.h);
        grad.addColorStop(0, '#fff7d6');
        grad.addColorStop(0.5, colors[1]);
        grad.addColorStop(1, '#b8860b');
        g.fillStyle = grad;
      } else {
        g.fillStyle = it.color;
      }
      g.fillText(it.text, it.x + it.w / 2, it.y + it.h / 2, it.fill ? it.w * 0.88 : it.w);
      g.restore();
    });
  }

  function buildCleanCanvas(v) {
    canvas.height = RATIOS[f('ratio')];
    const W = 1080, H = canvas.height;
    const text = (value, x, y, w, size, extra = {}) => value && items.push({ text: value, x, y, w, h: extra.h || size * 1.5, size, color: colors[2], ...extra });
    items = [];
    const background = files.bg?.[0] || aiImage;
    if (background) items.push({ img: background, x: 0, y: 0, w: W, h: H, cover: true, fixed: true });
    if (files.logo?.[0]) items.push({ img: files.logo[0], x: 48, y: 38, w: 150, h: H * 0.08 });
    (files.product || []).forEach((img, i) => items.push({ img, x: 240 + i * 30, y: H * 0.35, w: 600, h: H * 0.42 }));

    const brandText = cleanBrandName(f('displayBrand'));
    if (brandText) text(brandText, 48, 44, 190, 32, { bold: true, fill: 'rgba(10,12,16,0.78)', color: colors[1], h: 60 });

    const goalShort = String(f('goal') || '').split(/[–-]/)[0].trim();
    if (goalShort && goalShort.length <= 24) text(goalShort, W * 0.33, H * 0.055, W * 0.34, 24, { bold: true, fill: rgba(colors[1], 0.92), color: '#111111', h: 46 });

    text(v.headline || f('product'), 60, H * 0.13, W - 120, Math.min(70, H * 0.068), { bold: true });
    if (v.sub) text(v.sub, 72, H * 0.225, W - 144, 30, { color: rgba(colors[2], 0.92) });

    // ดึงจุดเด่นจากช่อง benefits ก่อน ถ้าว่างให้แยกจากข้อความ brief สั้น ๆ
    let benefitLines = f('benefits').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 3);
    if (!benefitLines.length && f('need').trim()) {
      benefitLines = f('need').split(/[\n|•]+/).map((s) => s.trim()).filter((s) => s.length > 3 && s.length <= 36).slice(0, 3);
    }
    benefitLines.forEach((line, i) => {
      const gap = 18;
      const colW = (W - 120 - gap * (benefitLines.length - 1)) / benefitLines.length;
      const cardY = f('cta').trim() ? H * 0.785 : H * 0.83;
      text(line, 60 + i * (colW + gap), cardY, colW, 25, {
        bold: true,
        fill: rgba('#0d1016', 0.78),
        color: '#ffffff',
        h: 92
      });
    });
    if (f('cta').trim()) text(f('cta').trim(), W * 0.29, H * 0.905, W * 0.42, 28, { bold: true, fill: colors[1], color: '#111111', h: 62 });
    draw();
  }

  // เรียก Art Director Layer -> สร้างภาพ 3 แบบพร้อมกัน (จำกัด concurrency = 2 เพื่อกัน Error 429)
  const makeVariations = (button, isEdit) => async () => {
    if (!f('product').trim()) return say('กรุณาใส่ชื่อสินค้าหรือหัวข้อก่อน');
    if (!window.studioAI) return say('ยังโหลดระบบ AI ไม่เสร็จ');
    const mode = box.querySelector('input[name="genMode"]:checked')?.value || 'clean2step';
    button.disabled = true;
    say('Art Director กำลังออกแบบ 3 สไตล์ที่ไม่ซ้ำเดิม...');
    try {
      const ad = await window.studioAI({
        step: 'art_director',
        brand: f('displayBrand') || cleanBrandName(f('campaignInternal')) || f('product'),
        displayBrand: f('displayBrand') || cleanBrandName(f('campaignInternal')),
        headline: f('product'),
        topic: `${f('product')} ${f('need')}`,
        need: f('need'),
        benefits: f('benefits'),
        price: f('price'),
        cta: f('cta'),
        audience: f('customer'),
        goal: f('goal'),
        concept: f('concept'),
        layout: f('layout'),
        ratio: f('ratio'),
        edit: isEdit ? f('edit') : '',
        recentHistory: getHistory(),
        refs: selectedRefs()
      });

      if (!f('query').trim()) $('[data-f="query"]').value = ad.search_words || '';
      renderFontLinks(ad.font_suggestions || []);
      $('[data-refs]').innerHTML = window.refLinks((f('query') || f('product')).split(',')[0], f('product'));

      variations = (ad.variations || []).slice(0, 3).map((v) => ({ ...v, mode, loading: true, image: '', error: '' }));
      selectedIdx = 0;
      renderGrid();

      const session = (await window.sb.auth.getSession()).data.session;
      let done = 0;
      const total = variations.length;
      say(`กำลังสร้างภาพ 0/${total}...`);

      // แบ่งยิงพร้อมกันทีละรอบ (concurrency = 2) ด้วย Promise.allSettled
      const worker = async (v) => {
        try {
          const promptText = mode === 'clean2step' ? v.clean_bg_prompt : v.image_prompt;
          v.image = await generateSingleImage(promptText, session);
          pushHistory(v);
        } catch (err) {
          v.error = err.message;
        } finally {
          v.loading = false;
          done++;
          say(done < total ? `กำลังสร้างภาพ ${done}/${total}...` : `สร้างครบ ${total} แบบแล้ว — กดเลือกรูปที่ชอบได้เลย`);
          renderGrid();
        }
      };

      const queue = [...variations];
      await Promise.allSettled(Array.from({ length: Math.min(2, queue.length) }, async () => {
        while (queue.length) await worker(queue.shift());
      }));

      const firstOk = variations.findIndex((v) => v.image);
      if (firstOk >= 0) {
        selectedIdx = firstOk;
        activeImageDataUrl = variations[firstOk].image;
        const v = variations[firstOk];
        colors = [v.bg, v.accent, v.ink].map((c, idx) => (/^#[0-9a-f]{6}$/i.test(c) ? c : colors[idx]));
        syncColors();
        aiImage = await new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = v.image; });
        if (mode === 'clean2step') {
          $('[data-canvas-wrap]').hidden = false;
          buildCleanCanvas(v);
        }
        renderGrid();
      }
    } catch (e) {
      say(e.message);
    }
    button.disabled = false;
  };

  window.openMockup = (c) => {
    const set = (n, v) => { $(`[data-f="${n}"]`).value = v && v !== '-' ? v : ''; };
    set('product', c.title);
    set('campaignInternal', c.project);
    set('displayBrand', cleanBrandName(c.project));
    set('goal', c.objective);
    set('need', c.need);
    set('benefits', '');
    set('cta', ''); // ไม่บังคับใส่ปุ่ม CTA อัตโนมัติ
    set('customer', '');
    set('price', '');
    set('edit', '');
    set('query', c.keywords || '');
    $('[data-f="concept"]').value = Object.keys(STYLES)[0];
    $('[data-f="layout"]').value = LAYOUTS[0];
    $('[data-web]').innerHTML = '';
    $('[data-grid]').innerHTML = '';
    $('[data-canvas-wrap]').hidden = true;
    variations = [];
    items = [];
    activeImageDataUrl = '';
    box.showModal();
    $('[data-make]').click();
  };

  $('[data-make]').onclick = makeVariations($('[data-make]'), false);
  $('[data-fix]').onclick = makeVariations($('[data-fix]'), true);

  const point = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
  canvas.onpointerdown = (e) => {
    const [x, y] = point(e);
    const it = [...items].reverse().find((i) => !i.fixed && x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h);
    if (it) { drag = { it, dx: x - it.x, dy: y - it.y }; canvas.setPointerCapture(e.pointerId); }
  };
  canvas.onpointermove = (e) => { if (!drag) return; const [x, y] = point(e); drag.it.x = x - drag.dx; drag.it.y = y - drag.dy; draw(); };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };

  const currentExportDataUrl = () => ($('[data-canvas-wrap]').hidden && activeImageDataUrl) ? activeImageDataUrl : canvas.toDataURL('image/png');

  $('[data-download]').onclick = () => {
    const dataUrl = currentExportDataUrl();
    if (!dataUrl) return say('ยังไม่มีภาพให้ดาวน์โหลด');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'mockup.png';
    a.click();
  };

  $('[data-pdf]').onclick = () => {
    const dataUrl = currentExportDataUrl();
    if (!dataUrl) return say('ยังไม่มีภาพให้ Export');
    const w = window.open('', '_blank');
    if (!w) return say('กรุณาอนุญาต pop-up');
    w.document.write(`<title>mockup</title><style>@page{margin:8mm}img{display:block;margin:auto;max-width:100%;max-height:96vh}</style><img src="${dataUrl}">`);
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
      const hInches = RATIOS[f('ratio')] / 108;
      deck.defineLayout({ name: 'M', width: 10, height: hInches });
      deck.layout = 'M';
      const slide = deck.addSlide();
      slide.background = { color: colors[0].slice(1) };
      slide.addImage({ data: currentExportDataUrl(), x: 0, y: 0, w: 10, h: hInches });
      await deck.writeFile({ fileName: 'mockup.pptx' });
    } catch (e) { say(e.message); }
  };
})();