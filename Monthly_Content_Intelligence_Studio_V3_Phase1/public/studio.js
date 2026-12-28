// AI Storyboard: Import ไฟล์แม่นยำ -> แยก Mockup (Static/Album) กับ Storyboard (Reel/Video) -> PPTX / PDF
(() => {
  const css = 'width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid var(--line-strong);border-radius:8px;font:inherit;background:#fff;color:var(--ink)';
  const btn = 'padding:9px 14px;border:1px solid var(--brand);border-radius:8px;background:var(--brand);color:#fff;cursor:pointer;font-weight:600';
  const btnMock = 'padding:9px 14px;border:1px solid var(--line-strong);border-radius:8px;background:#fff;color:var(--brand);cursor:pointer;font-weight:600';
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // แยกประเภทงาน: Static / Album -> Mockup เท่านั้น | อื่น ๆ (Reel, Video, Clip ฯลฯ) -> Storyboard เท่านั้น
  const isMockupFormat = (format) => /static|album|image|photo|poster|carousel|single|ภาพนิ่ง|อัลบั้ม|รูปภาพ|โพสต์ภาพ/i.test(String(format || ''));

  const box = document.createElement('div');
  box.innerHTML = `
    <div class="card drop p-5" style="margin-bottom:16px">
      <h2 class="panel-title">เริ่มจากไฟล์แผนงาน</h2>
      <p class="panel-note" style="margin-bottom:8px">รับ PPTX, PDF, TXT และ CSV ระบบจะแยกงานภาพนิ่งไป Mockup และงานวิดีโอไปเขียนบท</p>
      <input type="file" accept=".pptx,.pdf,.txt,.csv,.md" data-import aria-label="ไฟล์แผนงาน"><div data-projects></div></div>
    <form class="card p-5" style="display:grid;gap:16px">
      <div><h2 class="panel-title">เริ่มจากโจทย์ใหม่</h2><p class="panel-note">พิมพ์แค่เรื่องที่อยากทำก็พอ AI เลือกเป้าหมาย คิดไอเดีย เขียนบท และสร้างภาพทุกฉากให้</p></div>
      <label class="tool-label">สินค้าหรือเรื่องที่อยากทำ<textarea name="topic" required rows="2" style="${css}" placeholder="เช่น กาแฟดริปแก้วแรกของวัน สำหรับคนทำงานเช้า"></textarea></label>
      <div class="mk-opts">
        <label class="tool-label">ความยาวคลิป<select name="duration" style="${css}"><option value="15">15 วินาที</option><option value="30" selected>30 วินาที</option><option value="45">45 วินาที</option><option value="60">60 วินาที</option><option value="90">90 วินาที</option></select></label>
        <label class="tool-label">สัดส่วนภาพ<select name="ratio" style="${css}"><option value="9:16">แนวตั้ง 9:16</option><option value="4:5">ฟีด 4:5</option><option value="1:1">จัตุรัส 1:1</option><option value="16:9">แนวนอน 16:9</option></select></label>
        <label class="tool-label">สไตล์ภาพ<input name="look" list="sbLooks" style="${css}" placeholder="เว้นว่างให้ AI เลือกให้"><datalist id="sbLooks">${['ภาพถ่ายสมจริงแบบโฆษณา', 'ภาพยนตร์ แสงดราม่า', 'ฟิล์มย้อนยุค', 'สารคดีถ่ายมือถือ', 'ลายเส้นดินสอแบบสตอรี่บอร์ด', 'ภาพวาดสีน้ำ', 'การ์ตูนญี่ปุ่น', '3D แอนิเมชัน', 'งานตัดกระดาษ', 'สต็อปโมชันดินปั้น'].map((l) => `<option value="${l}">`).join('')}</datalist></label>
      </div>
      <div class="rf-row"><button type="button" data-full class="btn-main">ทำให้ทั้งหมด</button><button class="btn-line">ขอดู 3 ไอเดียก่อน</button><span class="panel-note" data-ref-note></span></div>
      <details><summary>กำหนดเอง</summary>
      <div class="sb-grid">
        <label class="tool-label">ชื่อแบรนด์<input name="brand" style="${css}"></label>
        <label class="tool-label">กลุ่มเป้าหมาย<input name="audience" placeholder="เช่น คนขอนแก่น วัยทำงาน" style="${css}"></label>
        <label class="tool-label">น้ำเสียง<input name="tone" placeholder="เช่น เป็นกันเอง" style="${css}"></label>
      </div>
      <div style="margin-top:16px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between"><h3 class="panel-title">เป้าหมาย</h3><button type="button" data-unsure style="${btnMock}">ให้ AI แนะนำเป้าหมาย</button></div>
        <div data-rec></div><div data-goals></div></div>
      <div><h3 class="panel-title" style="margin-top:16px">ประเภทคอนเทนต์</h3><div data-types></div></div>
      </details>
    </form>
    <p role="status" data-status style="margin:12px 0;font-weight:600"></p><div data-ideas></div><div data-board></div>`;
  window.mountTool('storyboard', box, () => refNote());
  const $ = (q) => box.querySelector(q);
  const say = (t) => { $('[data-status]').textContent = t; };
  let input, scenes = [], idea, images = [];
  let look = '', job = 0, tint = 'agency';
  let product, bases = [], caption = '', logo, meta = { agency: 'JUST MAKE IT', date: '' };

  const GOALS = {
    'Awareness – ทำให้คนรู้จัก': ['ไอเดียให้ความรู้ (Educational Idea)', 'เทคนิคและเคล็ดลับ (Tips & Tricks)', 'ข้อผิดพลาดที่คนมักทำ (Mistakes)', 'ลบความเชื่อผิด ๆ (Myth Busting)', 'คอนเทนต์ที่คนรู้สึกร่วม (Relatable Content)', 'กระแสและความบันเทิง (Trend & Entertainment)'],
    'Interest – ทำให้คนสนใจ': ['รีวิวสินค้า (Product Review)', 'การเปรียบเทียบ (Comparison)', 'เบื้องหลังธุรกิจ (Behind the Scenes)', 'หลักฐานทางสังคม (Social Proof)', 'คำถามที่พบบ่อย (FAQ)', 'การใช้งานจริง (Use Case)', 'การสาธิต (Demonstration)', 'กรณีศึกษาและเรื่องราว (Case Study / Story)'],
    'Consideration – ทำให้คนตัดสินใจ': ['ช่วยให้ลูกค้าพิจารณาว่าสินค้าตอบโจทย์หรือไม่'],
    'Conversion – ทำให้เกิดยอดขาย': ['เจาะสินค้า (Product Spotlight)', 'โปรโมชัน (Promotion)', 'ขายแบบชุด (Bundle Offer)']
  };
  const TYPES = ['ให้ AI เลือก', 'คอนเทนต์ให้ความรู้ (Educational)', 'คอนเทนต์ความบันเทิง (Entertainment)', 'คอนเทนต์สร้างความเชื่อมั่น (Trust-Building)', 'คอนเทนต์ส่งเสริมการขาย (Promotional)'];
  const pick = { goal: '', type: TYPES[0] };
  const chip = (k, v, label = v) => `<button type="button" data-${k}="${esc(v)}" aria-pressed="${pick[k] === v}" style="margin:3px 3px 3px 0;padding:6px 12px;font-size:14px;border:1px solid ${pick[k] === v ? 'var(--brand)' : 'var(--line-strong)'};border-radius:18px;cursor:pointer;background:${pick[k] === v ? 'var(--brand)' : '#fff'};color:${pick[k] === v ? '#fff' : 'var(--ink)'}">${esc(label)}</button>`;
  function chips() {
    $('[data-goals]').innerHTML = Object.entries(GOALS).map(([g, list]) => `<div style="margin-top:10px;font-size:14px;color:var(--muted)">${g}</div><div>${list.map((t) => chip('goal', `${g.split(' ')[0]}: ${t}`, t)).join('')}</div>`).join('');
    $('[data-types]').innerHTML = TYPES.map((t) => chip('type', t)).join('');
    ['goal', 'type'].forEach((k) => box.querySelectorAll(`[data-${k}]`).forEach((b) => { b.onclick = () => { pick[k] = pick[k] === b.dataset[k] ? (k === 'type' ? TYPES[0] : '') : b.dataset[k]; chips(); }; }));
  }
  chips();
  const useBrand = () => { const b = window.Brands.active(); $('[name=brand]').value = b.name; $('[name=audience]').value = b.audience || ''; $('[name=tone]').value = b.tone || ''; };
  useBrand();
  window.addEventListener('brandsaved', useBrand);

  // ภาพอ้างอิงที่เลือกไว้ในคลัง ใช้กำหนดอารมณ์และแสงของทุกฉาก
  const refNote = async () => { await window.Refs.ready; const n = window.Refs.chosen().length; $('[data-ref-note]').innerHTML = `${n ? `ใช้ ref ${n} ภาพจากคลัง` : 'ยังไม่ได้เลือก ref'} <a href="#refs">${n ? 'เปลี่ยน' : 'ไปเลือก'}</a>`; };
  const values = () => { const v = Object.fromEntries(new FormData($('form'))); v.brand = v.brand.trim() || window.Brands.active().name; return v; };
  const recommend = (v) => ask({ ...v, step: 'recommend', options: Object.entries(GOALS).flatMap(([g, l]) => l.map((t) => `${g.split(' ')[0]}: ${t}`)).join(', ') });

  $('[data-unsure]').onclick = (e) => {
    const form = values();
    if (!form.topic.trim()) return say('กรุณาใส่สินค้าหรือเรื่องที่อยากทำก่อน');
    run(e.target, async () => {
      const d = await recommend(form);
      pick.goal = d.goal; pick.type = d.type; chips();
      $('[data-rec]').innerHTML = `<p>เลือกให้แล้ว: <b>${esc(d.goal)}</b> / ${esc(d.type)}<br>${esc(d.reason)}</p>`;
    });
  };

  async function ask(body) {
    const session = window.sb && (await window.sb.auth.getSession()).data.session;
    if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
    const r = await fetch('/api/storyboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error);
    let parsed;
    try { parsed = JSON.parse(data.text.replace(/^```(json)?|```$/g, '').trim()); } catch { /* ตรวจด้านล่าง */ }
    if (body.step === 'audit') {
      if (!parsed || typeof parsed.hook_score !== 'number') throw new Error('AI ตรวจผลไม่ครบ กรุณากดใหม่อีกครั้ง');
      return parsed;
    }
    const key = { analysis: 'good', import: 'contents', storyboard: 'scenes', recommend: 'goal', mockup: 'headline', art_director: 'variations', brief: 'headline', read_refs: 'picks' }[body.step] || 'ideas';
    if (!parsed?.[key]?.length) throw new Error('AI ตอบไม่ครบ กรุณากดใหม่อีกครั้ง');
    return parsed;
  }

  window.studioAI = ask;

  window.refLinks = (words, title) => [
    ['Google Images', 'https://www.google.com/search?tbm=isch&q=', `${words} advertising`],
    ['Pinterest', 'https://www.pinterest.com/search/pins/?q=', `${words} ad design`],
    ['Behance', 'https://www.behance.net/search/projects?search=', `${words} social media`],
    ['Meta Ad Library', 'https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=TH&q=', title],
    ['TikTok', 'https://www.tiktok.com/search?q=', title]
  ].map(([name, base, q]) => {
    const url = base + encodeURIComponent(q);
    return `<div style="margin:4px 0"><a href="${url}" target="_blank" rel="noopener">${name}</a> <button type="button" data-url="${url}">คัดลอก URL</button></div>`;
  }).join('');

  document.addEventListener('click', async (e) => {
    const url = e.target.dataset?.url;
    if (!url) return;
    try { await navigator.clipboard.writeText(url); e.target.textContent = 'คัดลอกแล้ว'; }
    catch { window.prompt('คัดลอก URL', url); }
  });

  const lib = (name, src) => window[name] ? null : new Promise((ok, fail) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = ok;
    el.onerror = () => fail(new Error('โหลดตัวอ่านไฟล์ไม่ได้'));
    document.head.appendChild(el);
  });

  function detectThaiBrokenEncoding(text) {
    const sample = String(text || '');
    const dupMarks = (sample.match(/[\u0E48-\u0E4B]{2,}|[\u0E31\u0E34-\u0E3A\u0E47]{2,}/g) || []).length;
    const dupSyll = (sample.match(/([\u0E01-\u0E2E][\u0E31\u0E34-\u0E3A\u0E47-\u0E4E])[\u0E01-\u0E2E]?\1/g) || []).length;
    return { broken: dupMarks >= 2 || dupSyll >= 3, dupMarks, dupSyll };
  }

  function boxesOverlap(a, b) {
    if (!a || !b) return false;
    const ax2 = a.x + a.cx, ay2 = a.y + a.cy;
    const bx2 = b.x + b.cx, by2 = b.y + b.cy;
    const ix = Math.max(0, Math.min(ax2, bx2) - Math.max(a.x, b.x));
    const iy = Math.max(0, Math.min(ay2, by2) - Math.max(a.y, b.y));
    const inter = ix * iy;
    if (inter <= 0) return false;
    const minArea = Math.min(Math.max(1, a.cx * a.cy), Math.max(1, b.cx * b.cy));
    return (inter / minArea) >= 0.45;
  }

  async function readFileWithAudit(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const issues = [];
    const seenCT = new Map();
    const seenLongText = new Map();
    let hiddenSkipped = 0;

    if (ext === 'pptx') {
      await lib('JSZip', 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
      const zip = await window.JSZip.loadAsync(file);
      const num = (n) => Number(n.match(/\d+/)[0]);
      const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b));
      const pages = [];

      for (let i = 0; i < names.length; i++) {
        const xml = new DOMParser().parseFromString(await zip.file(names[i]).async('string'), 'text/xml');
        const spTree = xml.getElementsByTagName('p:spTree')[0];
        const blocks = [];

        if (spTree) {
          [...spTree.children].forEach((el, zIdx) => {
            const tag = el.tagName || '';
            if (!tag.endsWith(':sp') && !tag.endsWith(':grpSp')) return;
            const txt = [...el.getElementsByTagName('a:p')]
              .map((q) => [...q.getElementsByTagName('a:t')].map((t) => t.textContent).join(''))
              .filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
            if (!txt) return;
            const off = el.getElementsByTagName('a:off')[0];
            const extEl = el.getElementsByTagName('a:ext')[0];
            const box = (off && extEl) ? {
              x: Number(off.getAttribute('x') || 0),
              y: Number(off.getAttribute('y') || 0),
              cx: Number(extEl.getAttribute('cx') || 0),
              cy: Number(extEl.getAttribute('cy') || 0)
            } : null;
            blocks.push({ zIdx, txt, box, hidden: false });
          });

          // ตรวจหากล่องข้อความที่ซ้อนทับกัน (อยู่เลเยอร์หลังและโดนทับเกิน 45%)
          for (let a = 0; a < blocks.length; a++) {
            for (let b = a + 1; b < blocks.length; b++) {
              if (boxesOverlap(blocks[a].box, blocks[b].box)) {
                const sameSpotText = blocks[a].txt.length >= 8 && blocks[b].txt.length >= 8 && blocks[a].txt !== blocks[b].txt;
                if (sameSpotText) {
                  blocks[a].hidden = true;
                  hiddenSkipped++;
                  issues.push({
                    level: 'warn',
                    msg: `สไลด์ ${i + 1}: พบกล่องข้อความซ้อน/ซ่อนอยู่ข้างหลัง — "${blocks[a].txt.slice(0, 48)}${blocks[a].txt.length > 48 ? '…' : ''}" (ระบบข้ามให้อัตโนมัติ)`
                  });
                  break;
                }
              }
            }
          }
        }

        const kept = blocks.filter((b) => !b.hidden);
        // จัดกลุ่มข้อความตามแกน X (คอลัมน์) + เรียงจากบนลงล่าง เพื่อให้ AI ไม่สลับวันที่/Format ข้ามการ์ด
        const contentCols = kept.filter((b) => b.box && b.box.x > 1600000);
        const colBuckets = [];
        contentCols.sort((a, b) => a.box.x - b.box.x).forEach((b) => {
          let bucket = colBuckets.find((c) => Math.abs(c.x - b.box.x) < 1200000);
          if (!bucket) { bucket = { x: b.box.x, items: [] }; colBuckets.push(bucket); }
          bucket.items.push(b);
        });
        let slideText = '';
        if (colBuckets.length >= 2) {
          slideText = colBuckets.map((col, ci) => {
            col.items.sort((a, b) => (a.box?.y || 0) - (b.box?.y || 0));
            return `[คอลัมน์ ${ci + 1}] ` + col.items.map((it) => it.txt).join(' | ');
          }).join('\n');
        } else {
          slideText = kept.map((b) => b.txt).join(' | ');
        }

        // ตรวจจับเลขรหัสซ้ำ เช่น CT.2 โผล่ซ้ำ
        (slideText.match(/\bCT\.\d+\b/gi) || []).forEach((code) => {
          const k = code.toUpperCase();
          if (seenCT.has(k)) {
            issues.push({ level: 'error', msg: `รหัส ${k} ซ้ำกัน (สไลด์ ${seenCT.get(k)} และสไลด์ ${i + 1})` });
          } else {
            seenCT.set(k, i + 1);
          }
        });

        // ตรวจข้อความยาวที่ซ้ำกันข้ามสไลด์
        kept.forEach((b) => {
          if (b.txt.length >= 35) {
            const sig = b.txt.toLowerCase();
            if (seenLongText.has(sig) && seenLongText.get(sig) !== i + 1) {
              issues.push({ level: 'warn', msg: `ข้อความซ้ำข้ามสไลด์ ${seenLongText.get(sig)} ↔ ${i + 1}: "${b.txt.slice(0, 42)}…"` });
            } else {
              seenLongText.set(sig, i + 1);
            }
          }
        });

        pages.push(`[สไลด์ ${i + 1}] ${slideText}`);
      }

      // ตรวจลำดับเลข CT.x ที่ขาดหาย
      const ctNums = [...seenCT.keys()].map((k) => Number(k.split('.')[1])).sort((a, b) => a - b);
      if (ctNums.length >= 2) {
        const missing = [];
        for (let n = ctNums[0]; n <= ctNums[ctNums.length - 1]; n++) {
          if (!ctNums.includes(n)) missing.push(`CT.${n}`);
        }
        if (missing.length) {
          issues.push({ level: 'warn', msg: `ลำดับรหัสกระโดด/หายไป: ${missing.join(', ')}` });
        }
      }

      return { text: pages.join('\n'), issues, ext, hiddenSkipped };
    }

    if (ext === 'pdf') {
      await lib('pdfjsLib', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      const pdfDoc = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
      let all = '', blank = 0;
      const pageImages = [];
      const maxVisionPages = Math.min(pdfDoc.numPages, 12);
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const text = (await page.getTextContent()).items.map((x) => x.str).join(' ').trim();
        if (text.length < 20) blank++;
        (text.match(/\bCT\.\d+\b/gi) || []).forEach((code) => {
          const k = code.toUpperCase();
          if (seenCT.has(k)) {
            issues.push({ level: 'error', msg: `รหัส ${k} ซ้ำกัน (หน้า ${seenCT.get(k)} และหน้า ${i})` });
          } else {
            seenCT.set(k, i);
          }
        });
        // แปลงหน้า PDF เป็นภาพ JPEG ส่งให้ Gemini Vision อ่านด้วยตา (แก้ปัญหาสระเพี้ยน/กล่องซ่อน/สลับคอลัมน์)
        if (i <= maxVisionPages) {
          try {
            const vp = page.getViewport({ scale: 1.35 });
            const cv = document.createElement('canvas');
            cv.width = vp.width;
            cv.height = vp.height;
            await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
            pageImages.push(cv.toDataURL('image/jpeg', 0.78).split(',')[1]);
          } catch { /* fallback ไปใช้ข้อความ */ }
        }
        all += `[หน้า ${i}] ${text}\n`;
      }
      if (pageImages.length) {
        issues.push({
          level: 'info',
          msg: `👁 เปิดโหมด Gemini Vision อ่านจากภาพจริง ${pageImages.length} หน้า (ป้องกันสระไทยเพี้ยนและสลับคอลัมน์)`
        });
      }
      if (pdfDoc.numPages > maxVisionPages) {
        issues.push({ level: 'warn', msg: `PDF มี ${pdfDoc.numPages} หน้า Gemini Vision อ่านภาพเฉพาะ ${maxVisionPages} หน้าแรก` });
      }
      if (blank && !pageImages.length) {
        issues.push({ level: 'warn', msg: `มี ${blank} หน้าที่แทบไม่มีข้อความ (อาจเป็นไฟล์ภาพ) ตัวอ่านข้อความอาจอ่านไม่ครบ` });
      }
      const enc = detectThaiBrokenEncoding(all);
      if (enc.broken) {
        issues.push({
          level: pageImages.length ? 'warn' : 'error',
          msg: pageImages.length
            ? `ชั้นข้อความ PDF มีสระไทยซ้อน (${enc.dupSyll} จุด) แต่ระบบสลับไปอ่านจากภาพด้วย Gemini Vision ให้แล้ว`
            : `ตรวจพบฟอนต์ภาษาไทยเพี้ยน/สระซ้อนในชั้นข้อความของ PDF (${enc.dupSyll} จุด) — แนะนำให้ Import ด้วยไฟล์ .pptx ต้นฉบับแทน`
        });
      }
      return { text: all, issues, ext, hiddenSkipped: 0, pageImages };
    }

    const plain = await file.text();
    const enc = detectThaiBrokenEncoding(plain);
    if (enc.broken) {
      issues.push({ level: 'warn', msg: 'พบสระ/วรรณยุกต์ภาษาไทยซ้อนผิดปกติในไฟล์ข้อความ' });
    }
    return { text: plain, issues, ext, hiddenSkipped: 0 };
  }

  $('[data-import]').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const area = $('[data-projects]');
    area.innerHTML = 'กำลังอ่านและตรวจสอบบั๊คในไฟล์...';
    try {
      const audit = await readFileWithAudit(file);
      const full = audit.text;
      const d = await ask({
        step: 'import',
        brand: file.name,
        doc: audit.pageImages?.length ? '(แนบภาพหน้า PDF ให้ Gemini Vision อ่านโดยตรงแล้ว — ยึดตามภาพเป็นหลัก)' : full.slice(0, 60000),
        refs: audit.pageImages?.length ? audit.pageImages : undefined
      });

      // กรองรายการซ้ำหรือรายการว่างออกเพื่อป้องกันนับเกิน
      const seen = new Set();
      let dupDropped = 0;
      const contents = (d.contents || []).filter((c) => {
        const title = String(c.title || '').trim();
        if (!title || title === '-') return false;
        const sig = `${title.toLowerCase()}|${String(c.date || '').trim()}|${String(c.format || '').trim().toLowerCase()}`;
        if (seen.has(sig)) {
          dupDropped++;
          return false;
        }
        seen.add(sig);
        return true;
      });
      if (dupDropped) {
        audit.issues.push({ level: 'warn', msg: `กรองรายการหัวข้อซ้ำออกให้อัตโนมัติ ${dupDropped} รายการ` });
      }
      if (full.length > 60000) {
        audit.issues.push({ level: 'warn', msg: 'ไฟล์ยาวเกิน 60,000 ตัวอักษร AI อ่านเฉพาะช่วงต้น' });
      }

      const hasError = audit.issues.some((x) => x.level === 'error');
      const healthHtml = audit.issues.length
        ? `<div style="padding:10px 12px;margin:6px 0;background:${hasError ? '#fef2f2' : '#fffbeb'};border:1px solid ${hasError ? '#ef4444' : '#f59e0b'};border-radius:8px;font-size:13px">
            <b>${hasError ? '⚠️ พบจุดผิดปกติในไฟล์' : '🔎 ตรวจพบข้อสังเกตในไฟล์'} (${audit.issues.length} จุด):</b>
            <ul style="margin:6px 0 0 18px;padding:0">${audit.issues.map((x) => `<li>${esc(x.msg)}</li>`).join('')}</ul>
          </div>`
        : `<div style="padding:8px 10px;margin:6px 0;background:#ecfdf5;border:1px solid #10b981;border-radius:8px;font-size:13px">✅ <b>ตรวจสุขภาพไฟล์ผ่าน:</b> ไม่พบกล่องซ้อน รหัสซ้ำ หรือข้อความเพี้ยน</div>`;

      area.innerHTML = `<p>${esc(d.summary)}</p>
        ${healthHtml}
        <p style="padding:8px 10px;background:var(--brand-soft);border:1px solid #BFCDEE;border-radius:8px"><b>นำเข้าสำเร็จ: ${contents.length} คอนเทนต์</b> (Static/Album → Mockup · Reel/วิดีโอ → Storyboard)</p>
        <button type="button" data-cal-all style="${btnMock}">เพิ่มทั้งหมดลงปฏิทิน</button> <span data-cal-say role="status"></span>` +
        contents.map((c, i) => {
          const mockOnly = isMockupFormat(c.format);
          const actionBtn = mockOnly
            ? `<button type="button" data-auto="${i}" style="${btn}">สร้างภาพอัตโนมัติ</button> <button type="button" data-idea="${i}" style="${btnMock}">ให้ AI คิดคอนเซ็ปต์</button> <button type="button" data-mock="${i}" style="${btnMock}">เปิดใน Mockup</button>`
            : `<button type="button" data-make="${i}" style="${btn}">เขียนบทเป็นฉาก</button>`;
          return `<div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;margin:6px 0">
            <b>${i + 1}. ${esc(c.project)}</b> | ${esc(c.date)} | <span style="padding:2px 8px;border-radius:12px;font-size:12px;background:${mockOnly ? 'var(--brand-soft)' : '#FFF3D6'};color:${mockOnly ? 'var(--brand-dark)' : '#7A4B00'}">${esc(c.format)}</span>
            <div style="margin:4px 0"><b>${esc(c.title)}</b></div>
            <small>${esc(c.need)}</small>
            <div style="margin-top:6px">${actionBtn}</div>
            <details style="margin-top:4px"><summary>Reference</summary>${window.refLinks(c.keywords, c.title)}</details>
          </div>`;
        }).join('');

      area.querySelector('[data-cal-all]').onclick = () => {
        const r = window.Calendar.addMany(contents);
        area.querySelector('[data-cal-say]').textContent = `เพิ่มแล้ว ${r.added} งาน${r.skipped ? ` มีอยู่ก่อนแล้ว ${r.skipped}` : ''}${r.undated ? ` ยังไม่มีวันที่ ${r.undated}` : ''}`;
      };
      area.querySelectorAll('[data-idea]').forEach((b) => {
        b.onclick = () => {
          if (!window.openConcepts) return say('ยังโหลดไม่เสร็จ');
          window.openConcepts(contents[b.dataset.idea]);
        };
      });
      area.querySelectorAll('[data-auto]').forEach((b) => {
        b.onclick = () => {
          if (!window.autoTemplate) return say('ยังโหลดเทมเพลตไม่เสร็จ');
          window.autoTemplate(contents[b.dataset.auto]);
        };
      });
      area.querySelectorAll('[data-mock]').forEach((b) => {
        b.onclick = () => {
          if (!window.openMockup) return say('ยังโหลด Mockup ไม่เสร็จ');
          window.openMockup(contents[b.dataset.mock]);
        };
      });
      area.querySelectorAll('[data-make]').forEach((b) => {
        b.onclick = () => run(b, () => writeScript(contents[b.dataset.make]));
      });
    } catch (err) { area.textContent = err.message; }
  };

  let source = null; // งานต้นทางของบทที่กำลังเขียน ใช้ตอนเก็บลงปฏิทิน
  async function script(next, about) {
    const refs = window.Refs.chosen().map((r) => r.data.split(',')[1]);
    const d = await ask({ ...next, step: 'storyboard', idea: about, look: next.look, refs });
    input = next;
    scenes = d.scenes;
    caption = d.caption || '';
    look = d.look || '';
    images = [];
    bases = [];
    job++;
    draw();
  }
  async function writeScript(c) {
    const v = values();
    idea = { title: c.title };
    source = c;
    meta.date = c.date || '';
    await script({ brand: c.brand || c.project || window.Brands.active().name, topic: c.title, duration: v.duration, ratio: v.ratio, look: v.look, goal: c.objective, type: c.format }, `${c.title} | สิ่งที่ต้องการ: ${c.need}`);
    $('[data-ideas]').innerHTML = '';
    $('[data-board]').scrollIntoView();
  }
  // เปิดจากปฏิทิน
  window.openStoryboard = (c) => { window.goTo('storyboard'); run($('[data-full]'), () => writeScript(c)); };

  async function run(button, task) {
    button.disabled = true;
    say('กำลังคิด อาจใช้เวลาสักครู่');
    try { const done = await task(); if (done !== null) say(done || ''); } catch (e) { say(e.message); }
    button.disabled = false;
  }

  async function ideasFor() {
    const v = values();
    if (!pick.goal) {
      say('กำลังเลือกเป้าหมายที่เหมาะกับเรื่องนี้');
      const d = await recommend(v);
      pick.goal = d.goal; if (pick.type === TYPES[0]) pick.type = d.type; chips();
      $('[data-rec]').innerHTML = `<p>เลือกให้แล้ว: <b>${esc(d.goal)}</b> / ${esc(d.type)}<br>${esc(d.reason)}</p>`;
    }
    say('กำลังคิดไอเดีย');
    const next = { ...v, ...pick };
    return [next, await ask(next)];
  }
  const useIdea = async (next, x) => { say('กำลังเขียนบท'); idea = x; source = null; await script(next, `${x.title} / ${x.angle} / ${x.hook}`); };
  function drawIdeas(holder, next, d, chosen) {
    holder.innerHTML = d.ideas.map((x, i) =>
      `<div class="card p-5" style="margin-bottom:8px">
          <b>${i === d.recommended ? 'แนะนำ: ' : ''}${esc(x.title)}</b><br>${[['audience', 'กลุ่มลูกค้า'], ['pain', 'ปัญหาหรือความต้องการ'], ['angle', 'มุมการเล่าเรื่อง'], ['hook', 'เปิดเรื่อง'], ['objective', 'เป้าหมาย']].map(([k, n]) => `<b>${n}:</b> ${esc(x[k])}`).join('<br>')}
          ${i === d.recommended ? `<br>${esc(d.why)}` : ''}<div class="rf-row" style="margin-top:10px"><button type="button" data-pick="${i}" class="btn-line">${i === chosen ? 'ใช้อยู่ เขียนบทใหม่' : 'ใช้ไอเดียนี้'}</button></div></div>`).join('');
    holder.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => run(b, async () => { await useIdea(next, d.ideas[b.dataset.pick]); $('[data-board]').scrollIntoView(); }); });
  }
  $('form').onsubmit = (e) => {
    e.preventDefault();
    run(e.submitter, async () => { const [next, d] = await ideasFor(); $('[data-board]').innerHTML = ''; job++; drawIdeas($('[data-ideas]'), next, d); });
  };
  $('[data-full]').onclick = (e) => {
    if (!$('form').reportValidity()) return;
    run(e.target, async () => {
      const [next, d] = await ideasFor();
      const i = d.ideas[d.recommended] ? d.recommended : 0;
      await useIdea(next, d.ideas[i]);
      $('[data-ideas]').innerHTML = `<details style="margin:12px 0"><summary>ดูไอเดียทั้งหมด ${d.ideas.length} แบบ</summary><div></div></details>`;
      drawIdeas($('[data-ideas] div'), next, d, i);
      return shootAll();
    });
  };

  // สร้างภาพทีละฉาก ฉากแรกที่ได้จะเป็นต้นแบบให้ฉากอื่น ตัวละครและโทนจึงต่อเนื่อง
  async function shootScene(i) {
    const s = scenes[i];
    const session = window.sb && (await window.sb.auth.getSession()).data.session;
    if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
    const first = images.findIndex((x, n) => x && n !== Number(i));
    const model = first >= 0 ? (await shrink(bases[first] || images[first])).split(',')[1] : '';
    const send = () => fetch('/api/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ aspect_ratio: input.ratio || '9:16', refs: model ? [model] : [], prompt: `${s.image_prompt || s.action}. ${look ? `Shared look: ${look}. ` : ''}${model ? 'Keep the same main character, clothing, color grade and visual style as the attached frame, but show this new moment with its own camera angle. ' : ''}Single film still, no text, no letters, no logo, no split panels.` })
    });
    let r = await send();
    for (const wait of [2500, 6000]) { if (r.status !== 429 && r.status !== 503) break; await new Promise((ok) => setTimeout(ok, wait)); r = await send(); }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `สร้างภาพไม่สำเร็จ (${r.status})`);
    return data.image;
  }
  // คืนข้อความสรุป และหยุดเองถ้าผู้ใช้เริ่มบทใหม่ระหว่างทาง
  async function shootAll() {
    const mine = job, todo = scenes.map((_, i) => i).filter((i) => !images[i]);
    let done = 0, err = '';
    const one = async () => {
      const i = todo.shift();
      try { const src = await shootScene(i); if (mine === job) show(i, src); } catch (e) { err = e.message; }
      if (mine === job) say(`สร้างภาพแล้ว ${++done} จาก ${scenes.length} ฉาก`);
    };
    done = scenes.length - todo.length;
    say(`กำลังสร้างภาพ ${scenes.length} ฉาก`);
    if (todo.length && !images.some(Boolean)) await one();
    await Promise.all([1, 2].map(async () => { while (todo.length && mine === job) await one(); }));
    const got = images.filter(Boolean).length;
    return mine !== job ? null : err ? `ได้ภาพ ${got} จาก ${scenes.length} ฉาก ที่เหลือสร้างไม่สำเร็จ: ${err}` : 'บทและภาพครบทุกฉากแล้ว';
  }

  function draw() {
    const field = (i, k, n, rows = 2) => `<label>${n}<textarea rows="${rows}" data-i="${i}" data-k="${k}" class="field">${esc(scenes[i][k])}</textarea></label>`;
    $('[data-board]').innerHTML = `<h3>${esc(idea.title)}</h3>
      <div class="rf-row" style="margin-top:8px"><button type="button" data-gen-all class="btn-main">สร้างภาพทุกฉากที่ยังไม่มี</button><button type="button" data-pptx class="btn-line">บันทึก PPTX</button><button type="button" data-pdf class="btn-line">บันทึก PDF</button><button type="button" data-cal class="btn-line">${source?.calId ? 'ส่งบทเข้ารอตรวจ' : 'เพิ่มลงปฏิทิน'}</button><button type="button" data-audit-sb class="btn-line">ตรวจคำผิดและให้คะแนน Hook</button></div>
      <div data-audit-sb-out></div>
      <div class="sb-board">${scenes.map((s, i) => `<fieldset class="card sb-scene">
        <legend>ฉากที่ ${i + 1} (${esc(s.seconds)} วินาที)</legend>
        <div class="sb-pic"><img data-view="${i}" alt="ภาพฉากที่ ${i + 1}" ${images[i] ? `src="${images[i]}"` : 'hidden'}><span ${images[i] ? 'hidden' : ''}>ยังไม่มีภาพ</span></div>
        <div>${field(i, 'script', 'บทพูดหรือเสียงบรรยาย', 3)}${field(i, 'text', 'ข้อความบนหน้าจอ')}</div>
        <div class="rf-row"><button type="button" data-gen="${i}" class="btn-line">สร้างภาพ</button><label class="link-btn rf-up">ใช้รูปของฉัน<input type="file" accept="image/png,image/jpeg" data-img="${i}"></label><button type="button" data-add="${i}" class="link-btn">ใส่สินค้า</button></div>
        <details><summary>รายละเอียดฉาก</summary>${field(i, 'visual', 'ภาพในเฟรม')}${field(i, 'action', 'เหตุการณ์')}${field(i, 'shot', 'ระยะภาพและมุมกล้อง')}${field(i, 'seconds', 'เวลา (วินาที)', 1)}${field(i, 'image_prompt', 'คำสั่งสร้างภาพ ภาษาอังกฤษ', 4)}<button type="button" data-copy="${i}" class="link-btn">คัดลอกคำสั่งสร้างภาพ</button></details>
      </fieldset>`).join('')}</div>
      <div class="card p-5"><div class="sb-grid">
        <label>แคปชัน<textarea rows="5" data-caption class="field">${esc(caption)}</textarea></label>
        <label>ลักษณะภาพที่ใช้ร่วมกันทุกฉาก<textarea rows="5" data-look class="field">${esc(look)}</textarea></label>
        <label>ชื่อเอเจนซี่บนเอกสาร<input data-meta="agency" value="${esc(meta.agency)}" class="field"></label>
        <label>วันที่โพสต์<input data-meta="date" value="${esc(meta.date)}" placeholder="05.01.2570" class="field"></label>
        <label>โลโก้บนเอกสาร<input type="file" accept="image/png,image/jpeg" data-logo></label>
        <label>รูปสินค้า พื้นหลังโปร่งใสจะสวยที่สุด<input type="file" accept="image/png,image/jpeg" data-product></label>
        <label>สีเอกสาร<select data-tint class="field"><option value="agency">แดง Just Make It</option><option value="brand">สีของแบรนด์</option></select></label>
      </div></div>`;
    $('[data-tint]').value = tint;
    $('[data-tint]').onchange = (e) => { tint = e.target.value; if (tint === 'brand' && !window.Brands.active().colors) say('แบรนด์นี้ยังไม่ได้ตั้งสี จะใช้สีแดงไปก่อน'); };
    $('[data-look]').oninput = (e) => { look = e.target.value; };
    $('[data-gen-all]').onclick = (e) => run(e.target, shootAll);
    $('[data-cal]').onclick = () => {
      if (source?.calId && window.Calendar.get(source.calId)) { if (window.Calendar.update(source.calId, { status: 'review' })) say('เปลี่ยนสถานะเป็นรอตรวจแล้ว'); return; }
      const r = window.Calendar.add({ title: idea.title, date: meta.date, format: source?.format || 'Reel', objective: input.goal, need: source?.need || idea.hook || caption, project: input.brand, status: 'in_progress' });
      if (r) say(r.added ? (r.item.date ? 'เพิ่มลงปฏิทินแล้ว' : 'เพิ่มลงปฏิทินแล้ว ยังไม่กำหนดวัน') : 'งานนี้อยู่ในปฏิทินแล้ว');
    };
    window.Brands.toolsTouched = true;

    const auditBtn = box.querySelector('[data-audit-sb]');
    if (auditBtn) {
      auditBtn.onclick = () => run(auditBtn, async () => {
        const out = box.querySelector('[data-audit-sb-out]');
        const scriptText = scenes.map((s, i) => `ฉาก ${i + 1} (${s.seconds}วิ): ${s.text || ''} | บทพูด: ${s.script || ''}`).join('\n');
        const res = await ask({
          step: 'audit',
          brand: input.brand || 'แบรนด์',
          displayBrand: input.brand || '',
          goal: input.goal || '',
          type: input.type || 'Reel',
          headline: idea.title || '',
          sub: $('[data-caption]')?.value || '',
          scriptText
        });
        const scoreColor = res.hook_score >= 8 ? '#059669' : res.hook_score >= 6 ? '#d97706' : '#dc2626';
        const bd = res.score_breakdown || {};
        out.innerHTML = `<div style="margin:6px 0 12px;padding:12px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;font-size:13px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <b>${res.proofread_ok ? '✅ ไม่พบคำผิดร้ายแรง' : '⚠️ พบจุดควรแก้คำ/ข้อมูล'} — ${esc(res.proofread_summary)}</b>
            <span style="padding:4px 10px;border-radius:999px;background:${scoreColor};color:#fff;font-weight:700">Hook ${res.hook_score}/10</span>
          </div>
          <div style="margin:6px 0;color:#334155">${esc(res.hook_verdict)} · ความน่าสนใจ ${bd.curiosity ?? '-'}/10 · ชัดเจน ${bd.clarity ?? '-'}/10 · ประโยชน์ ${bd.benefit ?? '-'}/10 · หยุดนิ้ว ${bd.thumb_stop ?? '-'}/10</div>
          ${(res.spelling_issues || []).length ? `<div style="margin-top:6px"><b>จุดคำผิด/ภาษา:</b><ul style="margin:4px 0 0 18px">${res.spelling_issues.map((x) => `<li><code>${esc(x.found)}</code> → <b>${esc(x.fix)}</b> (${esc(x.reason)})</li>`).join('')}</ul></div>` : ''}
          ${(res.fact_warnings || []).length ? `<div style="margin-top:6px;color:#b45309"><b>คำเตือนตัวเลข/ข้อเท็จจริง:</b><ul style="margin:4px 0 0 18px">${res.fact_warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
          ${(res.improvements || []).length ? `<div style="margin-top:6px"><b>แนะนำปรับให้แรงขึ้น:</b><ul style="margin:4px 0 0 18px">${res.improvements.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
          ${(res.better_headlines || []).length ? `<div style="margin-top:8px"><b>ตัวอย่าง Hook/พาดหัวที่คมกว่า:</b> ${res.better_headlines.map((h) => `<span style="display:inline-block;margin:2px 4px 2px 0;padding:3px 8px;border:1px solid #cbd5e1;border-radius:6px;background:#fff">${esc(h)}</span>`).join('')}</div>` : ''}
        </div>`;
      });
    }
    box.querySelectorAll('[data-k]').forEach((t) => { t.oninput = () => { scenes[t.dataset.i][t.dataset.k] = t.value; }; });
    box.querySelectorAll('[data-img]').forEach((f) => {
      f.onchange = () => {
        const reader = new FileReader();
        reader.onload = () => show(f.dataset.img, reader.result);
        if (f.files[0]) reader.readAsDataURL(f.files[0]);
      };
    });
    box.querySelectorAll('[data-copy]').forEach((b) => {
      b.onclick = async () => {
        const p = `${scenes[b.dataset.copy].image_prompt || scenes[b.dataset.copy].action}. ${look} Aspect ratio ${input.ratio || '9:16'}, no text, no logo.`;
        try { await navigator.clipboard.writeText(p); say('คัดลอกแล้ว นำไปวางในแอปสร้างภาพที่ใช้อยู่'); }
        catch { window.prompt('คัดลอกข้อความนี้', p); }
      };
    });
    box.querySelectorAll('[data-gen]').forEach((b) => {
      b.onclick = () => run(b, async () => { const mine = job, src = await shootScene(b.dataset.gen); if (mine === job) show(b.dataset.gen, src); });
    });
    $('[data-product]').onchange = (e) => {
      const reader = new FileReader();
      reader.onload = () => { product = reader.result; say('เพิ่มรูปสินค้าแล้ว กด "ใส่สินค้า" ในฉากที่ต้องการ'); };
      if (e.target.files[0]) reader.readAsDataURL(e.target.files[0]);
    };
    box.querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => addProduct(b.dataset.add).catch(() => say('เปิดรูปไม่ได้')); });
    box.querySelectorAll('[data-meta]').forEach((f) => { f.oninput = () => { meta[f.dataset.meta] = f.value; }; });
    $('[data-caption]').oninput = (e) => { caption = e.target.value; };
    $('[data-logo]').onchange = (e) => {
      const reader = new FileReader();
      reader.onload = () => { logo = reader.result; };
      if (e.target.files[0]) reader.readAsDataURL(e.target.files[0]);
    };
    $('[data-pptx]').onclick = () => pptx().catch((e) => say(e.message));
    $('[data-pdf]').onclick = pdf;
  }

  const load = (src) => new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = src; });

  const shrink = async (src) => {
    const im = await load(src), k = Math.min(1, 511 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.floor(im.width * k); c.height = Math.floor(im.height * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.88);
  };

  async function addProduct(i) {
    if (!product || !images[i]) return say('ต้องมีทั้งรูปสินค้า และรูปของฉากนี้ก่อน');
    const bg = await load(bases[i] || images[i]);
    const item = await load(product);
    const c = document.createElement('canvas');
    c.width = bg.width;
    c.height = bg.height;
    const g = c.getContext('2d');
    g.drawImage(bg, 0, 0);
    const k = Math.min((c.width * 0.4) / item.width, (c.height * 0.4) / item.height);
    g.drawImage(item, (c.width - item.width * k) / 2, c.height * 0.95 - item.height * k, item.width * k, item.height * k);
    const base = bases[i] || images[i];
    show(i, c.toDataURL('image/jpeg', 0.9));
    bases[i] = base;
  }

  function show(i, src) {
    images[i] = src;
    bases[i] = undefined;
    const view = box.querySelector(`[data-view="${i}"]`);
    view.src = src;
    view.hidden = false;
    view.nextElementSibling.hidden = true;
  }

  // หัวเอกสารเป็นตัวหนังสือขาว สีแบรนด์ที่อ่อนเกินไปจึงใช้สีถัดไปที่เข้มพอ
  const docColor = () => { const dark = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 < 140; }; return (tint === 'brand' && window.Brands.active().colors?.find(dark)) || '#ED1F26'; };

  async function pptx() {
    if (!window.PptxGenJS) await new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
      s.onload = ok;
      s.onerror = () => fail(new Error('โหลดตัวสร้าง PPTX ไม่ได้'));
      document.head.appendChild(s);
    });
    const deck = new window.PptxGenJS();
    deck.layout = 'LAYOUT_WIDE';
    const font = 'Prompt', red = docColor().slice(1);
    const white = { fontFace: font, color: 'FFFFFF', bold: true, margin: 0 };
    const page = (board) => {
      const slide = deck.addSlide();
      slide.background = { color: red };
      if (logo) slide.addImage({ data: logo, x: 0.15, y: 0.2, w: 0.85, h: 0.85, sizing: { type: 'contain', w: 0.85, h: 0.85 } });
      slide.addText(meta.agency, { ...white, x: 1.07, y: 0.27, w: 1.9, h: 0.7, fontSize: 16 });
      if (board) slide.addText('STORY\nBOARD', { ...white, x: 2.95, y: 0.15, w: 1.9, h: 1, fontSize: 28, lineSpacingMultiple: 0.8 });
      slide.addText(`${idea.title}${meta.date ? `\nวันที่โพสต์ : ${meta.date}` : ''}`, { ...white, bold: false, x: 4.9, y: 0.25, w: 8.2, h: 1.15, fontSize: 18, align: 'right', fit: 'shrink' });
      return slide;
    };
    const xs = [0.35, 2.9, 5.43, 7.96, 10.51];
    const frame = (slide, i, x, y, w, h) => {
      if (images[i]) slide.addImage({ data: images[i], x, y, w, h, sizing: { type: 'cover', w, h } });
      else slide.addText('ใส่รูป', { shape: deck.ShapeType.roundRect, x, y, w, h, fill: { color: 'F1F3F7' }, color: red, align: 'center', fontFace: font });
    };
    for (let start = 0; start < scenes.length; start += 5) {
      const slide = page(true);
      scenes.slice(start, start + 5).forEach((s, j) => {
        frame(slide, start + j, xs[j], 1.55, 2.39, 2.9);
        slide.addText([
          { text: `ฉากที่ ${start + j + 1}`, options: { bold: true, color: red, fontSize: 12, breakLine: true } },
          { text: `ภาพ : ${s.visual}`, options: { breakLine: true } },
          { text: `มุมกล้อง : ${s.shot}`, options: { breakLine: true } },
          { text: `เวลา : ${s.seconds} วิ`, options: { breakLine: true } },
          { text: `เหตุการณ์ : ${s.action}`, options: { breakLine: true } },
          { text: `บทพูด : ${s.script}`, options: { breakLine: true } },
          { text: `ข้อความจอ : ${s.text}` }
        ], { shape: deck.ShapeType.roundRect, rectRadius: 0.08, x: xs[j], y: 4.55, w: 2.39, h: 2.85, fill: { color: 'FFFFFF' }, color: '111111', fontFace: font, fontSize: 10, valign: 'top', fit: 'shrink' });
      });
    }
    if (caption) {
      const slide = page(false);
      slide.addShape(deck.ShapeType.rect, { x: 0.35, y: 1.6, w: 12.6, h: 5.65, fill: { color: 'FFFFFF' } });
      frame(slide, 0, 0.8, 1.95, 3.3, 4.95);
      slide.addText(`แคปชัน :\n\n${caption}`, { x: 4.6, y: 1.95, w: 8, h: 4.95, fontFace: font, fontSize: 13, color: '111111', valign: 'top', fit: 'shrink' });
    }
    await deck.writeFile({ fileName: 'storyboard.pptx' });
  }

  function pdf() {
    const w = window.open('', '_blank');
    if (!w) return say('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาต pop-up');
    w.document.write(`<meta charset="utf-8"><title>storyboard</title><link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;700&display=swap" rel="stylesheet"><style>@page{size:A4 landscape;margin:8mm}body{font-family:Prompt,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:${docColor()};margin:0;padding:8px}
      h2{color:#fff}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.c{background:#fff;border-radius:10px;padding:8px;font-size:11px;break-inside:avoid}img{width:100%;aspect-ratio:${input.ratio === '16:9' ? '16/9' : '3/4'};object-fit:cover;border-radius:8px}</style>
      <h2>${esc(meta.agency)} | STORY BOARD<br>${esc(idea.title)} ${esc(meta.date)}</h2><div class="g">${scenes.map((s, i) => `<div class="c">${images[i] ? `<img src="${images[i]}">` : ''}<b style="color:${docColor()}">ฉากที่ ${i + 1} (${esc(s.seconds)} วิ)</b><p>ภาพ : ${esc(s.visual)}</p><p>มุมกล้อง : ${esc(s.shot)}</p><p>เหตุการณ์ : ${esc(s.action)}</p><p>บทพูด : ${esc(s.script)}</p><p>ข้อความจอ : ${esc(s.text)}</p></div>`).join('')}</div>${caption ? `<div class="c" style="margin-top:8px;white-space:pre-wrap">แคปชัน :\n${esc(caption)}</div>` : ''}`);
    w.document.close();
    setTimeout(() => w.print(), 1500);
  }
})();