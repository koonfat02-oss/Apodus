// AI Storyboard: Import ไฟล์แม่นยำ -> แยก Mockup (Static/Album) กับ Storyboard (Reel/Video) -> PPTX / PDF
(() => {
  const css = 'width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit';
  const btn = 'padding:10px 14px;border:0;border-radius:8px;background:#0f7c8c;color:#fff;cursor:pointer;font-weight:600';
  const btnMock = 'padding:10px 14px;border:0;border-radius:8px;background:#7c3aed;color:#fff;cursor:pointer;font-weight:600';
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // แยกประเภทงาน: Static / Album -> Mockup เท่านั้น | อื่น ๆ (Reel, Video, Clip ฯลฯ) -> Storyboard เท่านั้น
  const isMockupFormat = (format) => /static|album|image|photo|poster|carousel|single|ภาพนิ่ง|อัลบั้ม|รูปภาพ|โพสต์ภาพ/i.test(String(format || ''));

  const open = document.createElement('button');
  open.textContent = '✨ AI Storyboard';
  open.style.cssText = `${btn};position:fixed;left:12px;bottom:12px;z-index:9999`;

  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(920px,94vw);max-height:90vh;border:0;border-radius:14px;padding:20px;background:#fff;color:#0f172a;overflow:auto';
  box.innerHTML = `
    <button type="button" data-close style="float:right;${btn}">ปิด</button><h2 style="margin-top:0">AI Storyboard & Content Planner</h2>
    <div style="border:2px dashed #0f7c8c;border-radius:10px;padding:10px;margin-bottom:12px">
      <b>Import ไฟล์แผนงาน</b> (PPTX, PDF, TXT, CSV) <input type="file" accept=".pptx,.pdf,.txt,.csv,.md" data-import><div data-projects></div></div>
    <form style="display:grid;gap:8px">
      <input name="brand" required placeholder="ชื่อแบรนด์" style="${css}">
      <input name="audience" placeholder="กลุ่มเป้าหมาย" style="${css}">
      <input name="tone" placeholder="น้ำเสียง เช่น เป็นกันเอง" style="${css}">
      <input name="topic" required placeholder="ชื่อสินค้า หรือสิ่งที่อยากให้คิดคอนเทนต์" style="${css}">
      <div data-goals></div><button type="button" data-unsure style="${btn}">ไม่แน่ใจ / ให้ AI ช่วยวิเคราะห์แนะนำ</button><div data-rec></div>
      <b>ประเภทคอนเทนต์</b><div data-types></div>
      <label>ความยาวคลิป (วินาที)<select name="duration" style="${css}"><option>15</option><option selected>30</option><option>60</option></select></label>
      <button style="${btn}">คิดไอเดีย</button>
    </form>
    <p role="status" data-status></p><div data-ideas></div><div data-board></div>`;
  document.body.append(open, box);
  const $ = (q) => box.querySelector(q);
  const say = (t) => { $('[data-status]').textContent = t; };
  let input, scenes = [], idea, images = [];
  let product, bases = [], caption = '', logo, meta = { agency: 'JUST MAKE IT', date: '' };
  open.onclick = () => box.showModal();
  $('[data-close]').onclick = () => box.close();

  const GOALS = {
    'Awareness – ทำให้คนรู้จัก': ['ไอเดียให้ความรู้ (Educational Idea)', 'เทคนิคและเคล็ดลับ (Tips & Tricks)', 'ข้อผิดพลาดที่คนมักทำ (Mistakes)', 'ลบความเชื่อผิด ๆ (Myth Busting)', 'คอนเทนต์ที่คนรู้สึกร่วม (Relatable Content)', 'กระแสและความบันเทิง (Trend & Entertainment)'],
    'Interest – ทำให้คนสนใจ': ['รีวิวสินค้า (Product Review)', 'การเปรียบเทียบ (Comparison)', 'เบื้องหลังธุรกิจ (Behind the Scenes)', 'หลักฐานทางสังคม (Social Proof)', 'คำถามที่พบบ่อย (FAQ)', 'การใช้งานจริง (Use Case)', 'การสาธิต (Demonstration)', 'กรณีศึกษาและเรื่องราว (Case Study / Story)'],
    'Consideration – ทำให้คนตัดสินใจ': ['ช่วยให้ลูกค้าพิจารณาว่าสินค้าตอบโจทย์หรือไม่'],
    'Conversion – ทำให้เกิดยอดขาย': ['เจาะสินค้า (Product Spotlight)', 'โปรโมชัน (Promotion)', 'ขายแบบชุด (Bundle Offer)']
  };
  const TYPES = ['ให้ AI เลือก', 'คอนเทนต์ให้ความรู้ (Educational)', 'คอนเทนต์ความบันเทิง (Entertainment)', 'คอนเทนต์สร้างความเชื่อมั่น (Trust-Building)', 'คอนเทนต์ส่งเสริมการขาย (Promotional)'];
  const pick = { goal: '', type: TYPES[0] };
  const chip = (k, v) => `<button type="button" data-${k}="${esc(v)}" style="margin:3px;padding:6px 10px;border:1px solid #0f7c8c;border-radius:20px;cursor:pointer;background:${pick[k] === v ? '#0f7c8c' : '#fff'};color:${pick[k] === v ? '#fff' : '#0f7c8c'}">${esc(v)}</button>`;
  function chips() {
    $('[data-goals]').innerHTML = Object.entries(GOALS).map(([g, list]) => `<b>${g}</b><div>${list.map((t) => chip('goal', `${g.split(' ')[0]}: ${t}`)).join('')}</div>`).join('');
    $('[data-types]').innerHTML = TYPES.map((t) => chip('type', t)).join('');
    ['goal', 'type'].forEach((k) => box.querySelectorAll(`[data-${k}]`).forEach((b) => { b.onclick = () => { pick[k] = b.dataset[k]; chips(); }; }));
  }
  chips();

  $('[data-unsure]').onclick = (e) => {
    const form = Object.fromEntries(new FormData($('form')));
    if (!form.topic.trim()) return say('กรุณาใส่ชื่อสินค้าหรือหัวข้อก่อน');
    run(e.target, async () => {
      const d = await ask({ ...form, brand: form.brand || form.topic, step: 'recommend', options: Object.entries(GOALS).flatMap(([g, l]) => l.map((t) => `${g.split(' ')[0]}: ${t}`)).join(', ') });
      $('[data-rec]').innerHTML = `<p>แนะนำ: <b>${esc(d.goal)}</b> / ${esc(d.type)}<br>${esc(d.reason)}</p><button type="button" data-use style="${btn}">ใช้งานตามที่แนะนำ</button>`;
      $('[data-use]').onclick = () => { pick.goal = d.goal; pick.type = d.type; chips(); };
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
    const key = { import: 'contents', storyboard: 'scenes', recommend: 'goal', mockup: 'headline', art_director: 'variations' }[body.step] || 'ideas';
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

  async function readText(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'pptx') {
      await lib('JSZip', 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
      const zip = await window.JSZip.loadAsync(file);
      const num = (n) => Number(n.match(/\d+/)[0]);
      const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b));
      const pages = await Promise.all(names.map(async (n, i) => {
        const xml = new DOMParser().parseFromString(await zip.file(n).async('string'), 'text/xml');
        return `[สไลด์ ${i + 1}] ` + [...xml.getElementsByTagName('a:p')].map((q) => [...q.getElementsByTagName('a:t')].map((t) => t.textContent).join('')).filter(Boolean).join(' | ');
      }));
      return pages.join('\n');
    }
    if (ext === 'pdf') {
      await lib('pdfjsLib', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      const pdfDoc = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
      let all = '', blank = 0;
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const text = (await (await pdfDoc.getPage(i)).getTextContent()).items.map((x) => x.str).join(' ').trim();
        if (text.length < 20) blank++;
        all += `[หน้า ${i}] ${text}\n`;
      }
      if (blank) all += `(มี ${blank} หน้าที่แทบไม่มีข้อความ อาจเป็นรูป ยังอ่านไม่ได้)`;
      return all;
    }
    return file.text();
  }

  $('[data-import]').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const area = $('[data-projects]');
    area.innerHTML = 'กำลังอ่านและตรวจสอบรายการในไฟล์...';
    try {
      const full = await readText(file);
      const d = await ask({ step: 'import', brand: file.name, doc: full.slice(0, 60000) });
      // กรองรายการซ้ำหรือรายการว่างออกเพื่อป้องกันนับเกิน
      const seen = new Set();
      const contents = (d.contents || []).filter((c) => {
        const title = String(c.title || '').trim();
        if (!title || title === '-') return false;
        const sig = `${title.toLowerCase()}|${String(c.date || '').trim()}|${String(c.format || '').trim().toLowerCase()}`;
        if (seen.has(sig)) return false;
        seen.add(sig);
        return true;
      });
      const notes = [full.length > 60000 ? 'ไฟล์ยาว AI อ่านเฉพาะช่วงต้น' : '', (full.match(/\(มี \d+ หน้าที่.*\)/) || [''])[0]].join(' ');
      area.innerHTML = `<p>${esc(d.summary)} ${esc(notes)}</p>
        <p style="padding:8px 10px;background:#ecfeff;border:1px solid #06b6d4;border-radius:8px"><b>นำเข้าสำเร็จ: ${contents.length} คอนเทนต์</b> (Static/Album → Mockup · Reel/วิดีโอ → Storyboard)</p>` +
        contents.map((c, i) => {
          const mockOnly = isMockupFormat(c.format);
          const actionBtn = mockOnly
            ? `<button type="button" data-mock="${i}" style="${btnMock}">🖼 สร้าง Mockup (3 แบบ)</button>`
            : `<button type="button" data-make="${i}" style="${btn}">🎬 คิด Storyboard</button>`;
          return `<div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;margin:6px 0">
            <b>${i + 1}. ${esc(c.project)}</b> | ${esc(c.date)} | <span style="padding:2px 8px;border-radius:12px;font-size:12px;background:${mockOnly ? '#f3e8ff' : '#e0f2fe'};color:${mockOnly ? '#6d28d9' : '#0369a1'}">${esc(c.format)}</span>
            <div style="margin:4px 0"><b>${esc(c.title)}</b></div>
            <small>${esc(c.need)}</small>
            <div style="margin-top:6px">${actionBtn}</div>
            <details style="margin-top:4px"><summary>Reference</summary>${window.refLinks(c.keywords, c.title)}</details>
          </div>`;
        }).join('');

      area.querySelectorAll('[data-mock]').forEach((b) => {
        b.onclick = () => {
          if (!window.openMockup) return say('ยังโหลด Mockup ไม่เสร็จ');
          box.close();
          window.openMockup(contents[b.dataset.mock]);
        };
      });
      area.querySelectorAll('[data-make]').forEach((b) => {
        b.onclick = () => run(b, async () => {
          const c = contents[b.dataset.make];
          input = { brand: c.project, topic: c.title, duration: $('[name=duration]').value, goal: c.objective, type: c.format };
          const result = await ask({ ...input, step: 'storyboard', idea: `${c.title} | สิ่งที่ต้องการ: ${c.need}` });
          idea = { title: c.title };
          scenes = result.scenes;
          caption = result.caption || '';
          meta.date = c.date;
          images = [];
          bases = [];
          $('[data-ideas]').innerHTML = '';
          draw();
          $('[data-board]').scrollIntoView();
        });
      });
    } catch (err) { area.textContent = err.message; }
  };

  async function run(button, job) {
    button.disabled = true;
    say('กำลังคิด อาจใช้เวลาสักครู่...');
    try { await job(); say(''); } catch (e) { say(e.message); }
    button.disabled = false;
  }

  $('form').onsubmit = (e) => {
    e.preventDefault();
    input = Object.fromEntries(new FormData(e.target));
    if (!pick.goal) return say('กรุณาเลือกเป้าหมาย หรือให้ AI ช่วยแนะนำ');
    Object.assign(input, pick);
    run(e.submitter, async () => {
      const d = await ask(input);
      $('[data-board]').innerHTML = '';
      $('[data-ideas]').innerHTML = d.ideas.map((x, i) =>
        `<div style="border:2px solid ${i === d.recommended ? '#0f7c8c' : '#e2e8f0'};border-radius:10px;padding:12px;margin-bottom:8px">
          <b>${i === d.recommended ? '⭐ แนะนำ: ' : ''}${esc(x.title)}</b><br>${[['audience', 'กลุ่มลูกค้า (Audience)'], ['pain', 'ปัญหา/ความต้องการ (Pain Point)'], ['angle', 'มุมการเล่าเรื่อง (Content Angle)'], ['hook', 'เปิดเรื่อง (Hook)'], ['objective', 'เป้าหมาย (Objective)']].map(([k, n]) => `<b>${n}:</b> ${esc(x[k])}`).join('<br>')}
          ${i === d.recommended ? `<br><i>${esc(d.why)}</i>` : ''}<br><button data-pick="${i}" style="${btn}">เลือกไอเดียนี้</button></div>`).join('');
      box.querySelectorAll('[data-pick]').forEach((b) => {
        b.onclick = () => run(b, async () => {
          idea = d.ideas[b.dataset.pick];
          const result = await ask({ ...input, step: 'storyboard', idea: `${idea.title} / ${idea.hook}` });
          scenes = result.scenes;
          caption = result.caption || '';
          images = [];
          bases = [];
          draw();
        });
      });
    });
  };

  function draw() {
    $('[data-board]').innerHTML = `<h3>${esc(idea.title)}</h3><p>จำนวนทั้งหมด <b>${scenes.length} ฉาก</b> — กดแก้ข้อความและใส่รูปประกอบแต่ละฉากได้</p>
      <label>รูปสินค้า (PNG พื้นหลังโปร่งใสจะสวยสุด) <input type="file" accept="image/png,image/jpeg" data-product></label>
      <label>ชื่อเอเจนซี่<input data-meta="agency" value="${esc(meta.agency)}" style="${css}"></label>
      <label>วันที่โพสต์<input data-meta="date" value="${esc(meta.date)}" placeholder="05.01.2570" style="${css}"></label>
      <label>โลโก้ <input type="file" accept="image/png,image/jpeg" data-logo></label>
      <label>แคปชัน (Caption)<textarea rows="4" data-caption style="${css}">${esc(caption)}</textarea></label>` +
      scenes.map((s, i) => `<fieldset style="border:1px solid #cbd5e1;border-radius:10px;margin-bottom:8px">
        <legend>ฉากที่ ${i + 1} (${esc(s.seconds)} วินาที)</legend>
        <input type="file" accept="image/png,image/jpeg" data-img="${i}">
        <button type="button" data-gen="${i}" style="${btn}">สร้างภาพ</button>
        <button type="button" data-add="${i}" style="${btn}">ใส่สินค้า</button>
        <img data-view="${i}" ${images[i] ? `src="${images[i]}"` : 'hidden'} style="display:block;max-width:180px;border-radius:8px;margin:6px 0">
        <button type="button" data-copy="${i}" style="${btn}">คัดลอกคำสั่งสร้างภาพ</button>
        ${[['visual', 'ภาพในเฟรม (Visual / Frame)'], ['action', 'รายละเอียดเหตุการณ์ (Action)'], ['shot', 'ระยะภาพและมุมกล้อง (Shot / Camera Angle)'], ['script', 'บทพูด / เสียงบรรยาย (Dialogue / Voiceover)'], ['text', 'ข้อความบนหน้าจอ (On-screen Text)'], ['seconds', 'ระยะเวลา (วินาที)']].map(([k, n]) => `<label>${n}<textarea rows="2" data-i="${i}" data-k="${k}" style="${css}">${esc(s[k])}</textarea></label>`).join('')}
      </fieldset>`).join('') + `<button data-pptx style="${btn}">บันทึก PPTX</button> <button data-pdf style="${btn}">บันทึก PDF</button>`;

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
        const p = `สร้างภาพนิ่งแนวตั้ง 9:16 สมจริง สำหรับ storyboard โฆษณา แบรนด์ ${input.brand}. ภาพในฉาก: ${scenes[b.dataset.copy].action}. ไม่ต้องมีตัวหนังสือหรือโลโก้ในภาพ`;
        try { await navigator.clipboard.writeText(p); say('คัดลอกแล้ว นำไปวางในแอป Gemini เพื่อสร้างภาพ'); }
        catch { window.prompt('คัดลอกข้อความนี้', p); }
      };
    });
    box.querySelectorAll('[data-gen]').forEach((b) => {
      b.onclick = () => run(b, async () => {
        const s = scenes[b.dataset.gen];
        const session = window.sb && (await window.sb.auth.getSession()).data.session;
        if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
        const r = await fetch('/api/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ prompt: `photorealistic advertising storyboard frame, ${s.image_prompt || s.action}. no text, no logo` })
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        show(b.dataset.gen, data.image);
      });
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
  }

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
    const font = 'Prompt';
    const white = { fontFace: font, color: 'FFFFFF', bold: true, margin: 0 };
    const page = (board) => {
      const slide = deck.addSlide();
      slide.background = { color: 'ED1F26' };
      if (logo) slide.addImage({ data: logo, x: 0.15, y: 0.2, w: 0.85, h: 0.85, sizing: { type: 'contain', w: 0.85, h: 0.85 } });
      slide.addText(meta.agency, { ...white, x: 1.07, y: 0.27, w: 1.9, h: 0.7, fontSize: 16 });
      if (board) slide.addText('STORY\nBOARD', { ...white, x: 2.95, y: 0.15, w: 1.9, h: 1, fontSize: 28, lineSpacingMultiple: 0.8 });
      slide.addText(`${idea.title}${meta.date ? `\nวันที่โพสต์ : ${meta.date}` : ''}`, { ...white, bold: false, x: 4.9, y: 0.25, w: 8.2, h: 1.15, fontSize: 18, align: 'right', fit: 'shrink' });
      return slide;
    };
    const xs = [0.35, 2.9, 5.43, 7.96, 10.51];
    const frame = (slide, i, x, y, w, h) => {
      if (images[i]) slide.addImage({ data: images[i], x, y, w, h, sizing: { type: 'cover', w, h } });
      else slide.addText('ใส่รูป', { shape: deck.ShapeType.roundRect, x, y, w, h, fill: { color: 'FCE4E4' }, color: 'ED1F26', align: 'center', fontFace: font });
    };
    for (let start = 0; start < scenes.length; start += 5) {
      const slide = page(true);
      scenes.slice(start, start + 5).forEach((s, j) => {
        frame(slide, start + j, xs[j], 1.55, 2.39, 2.9);
        slide.addText([
          { text: `ฉากที่ ${start + j + 1}`, options: { bold: true, color: 'ED1F26', fontSize: 12, breakLine: true } },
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
    w.document.write(`<meta charset="utf-8"><title>storyboard</title><link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;700&display=swap" rel="stylesheet"><style>@page{size:A4 landscape;margin:8mm}body{font-family:Prompt,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#ed1c24;margin:0;padding:8px}
      h2{color:#fff}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.c{background:#fff;border-radius:10px;padding:8px;font-size:11px;break-inside:avoid}img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:8px}</style>
      <h2>${esc(meta.agency)} | STORY BOARD<br>${esc(idea.title)} ${esc(meta.date)}</h2><div class="g">${scenes.map((s, i) => `<div class="c">${images[i] ? `<img src="${images[i]}">` : ''}<b style="color:#ed1c24">ฉากที่ ${i + 1} (${esc(s.seconds)} วิ)</b><p>ภาพ : ${esc(s.visual)}</p><p>มุมกล้อง : ${esc(s.shot)}</p><p>เหตุการณ์ : ${esc(s.action)}</p><p>บทพูด : ${esc(s.script)}</p><p>ข้อความจอ : ${esc(s.text)}</p></div>`).join('')}</div>${caption ? `<div class="c" style="margin-top:8px;white-space:pre-wrap">แคปชัน :\n${esc(caption)}</div>` : ''}`);
    w.document.close();
    setTimeout(() => w.print(), 1500);
  }
})();
