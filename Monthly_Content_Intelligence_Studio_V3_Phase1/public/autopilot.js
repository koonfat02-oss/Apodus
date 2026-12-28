// ทำให้ทั้งไฟล์: ใส่ไฟล์แผนครั้งเดียว แล้วทำทุกงานตามลำดับโดยไม่ต้องกดอะไรอีก
// งานภาพนิ่ง: วิเคราะห์ หา ref ออกแบบ  งานวิดีโอ: เขียนบท สร้างภาพทุกฉาก
(() => {
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const brandId = window.Brands.active().id;
  const isStill = (format) => /static|album|image|photo|poster|carousel|single|story(?!board)|ภาพ|อัลบั้ม|สตอรี่|โพสต์/i.test(String(format || '')) && !/video|reel|clip|วิดีโอ|คลิป/i.test(String(format || ''));

  // เก็บผลทีละงาน ปิดหน้าไปแล้วกลับมาทำต่อได้
  const db = new Promise((ok, fail) => {
    const r = indexedDB.open('mcis_autopilot', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' }).createIndex('brand', 'brand');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  db.catch(() => {});
  const store = async (mode, job) => {
    const tx = (await db).transaction('items', mode), req = job(tx.objectStore('items'));
    return new Promise((ok, fail) => { tx.oncomplete = () => ok(req?.result); tx.onerror = tx.onabort = () => fail(tx.error); });
  };
  const clear = async (id) => { const keys = await store('readonly', (s) => s.index('brand').getAllKeys(id)); await store('readwrite', (s) => { keys.forEach((k) => s.delete(k)); }); };
  window.Autopilot = { clear, WAIT: [5, 15, 45, 60].map((m) => m * 60000) };
  const brandOf = (c) => (window.Themes.isActive(c.brand) && window.Brands.active().name !== 'แบรนด์ของฉัน' ? window.Brands.active().name : c.brand || window.Brands.active().name);

  let run = null, running = false, stopping = false, saveFailed = false, workers = null;
  const opened = new Set(), queue = [];
  const persist = (rec) => store('readwrite', (s) => s.put(rec)).catch(() => { saveFailed = true; });
  const saveHead = () => persist({ id: `${brandId}:head`, brand: brandId, file: run.file, issues: run.issues, opts: run.opts, brands: run.brands, total: run.items.length, go: run.go, saved: run.saved });
  const saveItem = (it) => persist({
    id: `${brandId}:${it.n}`, brand: brandId, n: it.n, c: it.c, still: it.still, mode: it.mode, concepts: it.concepts, status: it.status === 'doing' ? 'wait' : it.status, text: it.text,
    canva: it.canva, out: it.out?.kind === 'image' ? { ...it.out, variations: it.out.variations.map((v) => ({ ...v, busy: false, photo: v.photo?.src || null })) } : it.out
  });
  async function restore() {
    const list = await store('readonly', (s) => s.index('brand').getAll(brandId));
    const head = list.find((x) => x.id.endsWith(':head'));
    if (!head) return;
    const items = list.filter((x) => x !== head).sort((a, b) => a.n - b.n);
    for (const it of items) if (it.out?.kind === 'image') for (const v of it.out.variations) if (v.photo) v.photo = await window.Refs.decode(v.photo).catch(() => null);
    run = { file: head.file, issues: head.issues, opts: head.opts, brands: head.brands || [], items, go: head.go, saved: head.saved };
  }

  const box = document.createElement('div');
  box.innerHTML = `
    <label class="card drop ap-drop"><b>วางไฟล์แผนที่นี่ หรือกดเพื่อเลือกไฟล์</b><span class="panel-note">PowerPoint, PDF, Word, Excel, CSV, ข้อความ หรือรูปถ่ายแผน ระบบแยกงานแล้วทำให้เองทุกงาน</span><input type="file" accept=".pptx,.pdf,.docx,.xlsx,.xls,.csv,.txt,.md,image/png,image/jpeg,image/webp" data-file></label>
    <details class="ap-set"><summary>ตั้งค่า</summary><div class="mk-opts" style="margin-top:8px">
      <label class="tool-label">ขนาดภาพนิ่ง<select class="field" data-o="ratio"><option value="4:5">ฟีดแนวตั้ง 4:5</option><option value="1:1">จัตุรัส 1:1</option><option value="9:16">สตอรี่ 9:16</option><option value="16:9">แนวนอน 16:9</option></select></label>
      <label class="tool-label">ภาพนิ่งงานละ<select class="field" data-o="count"><option value="1">1 แบบ</option><option value="2">2 แบบ</option><option value="3" selected>3 แบบ</option><option value="4">4 แบบ</option></select></label>
      <label class="tool-label">ความยาวคลิป<select class="field" data-o="duration"><option value="15">15 วินาที</option><option value="30" selected>30 วินาที</option><option value="60">60 วินาที</option></select></label></div>
      <div class="mk-checks" style="margin-top:10px"><label><input type="checkbox" data-o="start" checked> เริ่มทำทุกงานเองหลังอ่านไฟล์</label><label><input type="checkbox" data-o="save" checked> ดาวน์โหลดผลให้เองเมื่อเสร็จทุกงาน</label><label><input type="checkbox" data-o="canva" checked> ส่งงานที่เสร็จเข้า Canva ให้เอง (เมื่อเชื่อม Canva แล้ว)</label><label><input type="checkbox" data-o="review" checked> ให้ AI ตรวจและแก้ภาพก่อนส่ง</label><label><input type="checkbox" data-o="lock" checked> หาสีของแบรนด์แล้วใช้กับทุกงาน</label><label><input type="checkbox" data-o="board"> ใช้ ref ที่เลือกไว้ในคลังกับทุกงาน แทนการค้นใหม่</label><label><input type="checkbox" data-o="label" checked> ใส่ป้าย "${window.Creator.LABEL}" บนภาพ</label></div></details><div data-canva-link></div>
    <p role="status" data-say class="rf-say"></p>
    <div data-run hidden><div class="rf-head"><h2 class="panel-title" data-title></h2><div class="rf-row"><button type="button" class="btn-line" data-stop>หยุดหลังงานนี้</button><button type="button" class="btn-main" data-go>ทำต่อ</button><button type="button" class="btn-main" data-zip>ดาวน์โหลดทั้งหมด</button></div></div>
      <div class="ap-bar"><i data-bar></i></div><details data-issues hidden><summary></summary><ul></ul></details><div class="ap-themes" data-themes></div><div class="ap-list" data-list></div></div>`;
  const $ = (q) => box.querySelector(q);
  const say = (t) => { $('[data-say]').textContent = t; };
  const opt = (n) => { const e = $(`[data-o="${n}"]`); return e.type === 'checkbox' ? e.checked : e.value; };

  const card = (it) => $(`[data-n="${it.n}"]`);
  const REFS = [['Google Images', 'https://www.google.com/search?tbm=isch&q=', ' advertising'], ['Pinterest', 'https://www.pinterest.com/search/pins/?q=', ' ad design'], ['Behance', 'https://www.behance.net/search/projects?search=', ' social media'], ['Meta Ad Library', 'https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=TH&q='], ['TikTok', 'https://www.tiktok.com/search?q=']];
  const links = (c) => REFS.map(([name, base, tail]) => { const url = esc(base + encodeURIComponent(tail && c.keywords && c.keywords !== '-' ? c.keywords + tail : c.title)); return `<li><a href="${url}" target="_blank" rel="noopener">${name}</a> <button type="button" class="link-btn" data-url="${url}">คัดลอก URL</button></li>`; }).join('');
  // ทุกปุ่มทำเองจนจบ ถ้ามีงานอื่นทำอยู่จะเข้าคิวเป็นงานถัดไป
  function buttons(it) {
    if (it.status === 'doing') return '';
    const b = (act, text, main) => `<button type="button" class="${main ? 'btn-main' : 'btn-line'}" data-act="${act}">${text}</button>`;
    const half = it.out && it.status === 'error';
    return (it.still
      ? b('auto', half ? 'ทำภาพที่ขาดต่อ' : it.out ? 'สร้างภาพใหม่' : 'สร้างภาพอัตโนมัติ', !it.out || half) + b('concepts', it.concepts ? 'คิดคอนเซ็ปต์ใหม่' : 'ให้ AI คิดคอนเซ็ปต์') + b('open', 'เปิดใน Mockup')
      : b('auto', half ? 'ทำภาพที่ขาดต่อ' : it.out ? 'เขียนบทและสร้างภาพใหม่' : 'เขียนบทและสร้างภาพ', !it.out || half) + (it.out ? b('open', 'เปิดใน Storyboard') : '')) + (it.out ? b('pptx', 'PPTX') + (window.Canva.on ? b('canva', it.canva ? 'ส่งเข้า Canva อีกครั้ง' : 'ส่งเข้า Canva') : '') : '');
  }
  const Kit = window.CreatorKit;
  const facts = (c) => [c.title, c.need, c.project, c.date, c.objective, brandOf(c)].join('\n');
  async function paint(it) {
    const el = card(it), o = it.out;
    if (!el) return;
    const about = o?.kind === 'image' ? o.brief?.insight : '';
    el.innerHTML = `<div class="rf-row" style="justify-content:space-between"><h3>${it.n + 1}. ${esc(it.c.title)}</h3><span class="ap-tag">${esc([it.c.date, it.c.format].filter((x) => x && x !== '-').join(' '))}</span></div>
      <p class="panel-note">${esc(it.c.need)}</p>${about ? `<p>${esc(about)}</p>` : ''}
      <div class="rf-row">${buttons(it)}</div>
      <p data-text role="status">${esc(it.text)}</p>${it.canva ? `<div class="rf-row">${it.canva.map((u, i) => `<a class="btn-line" href="${esc(u)}" target="_blank" rel="noopener">เปิดใน Canva${it.canva.length > 1 ? ` ${i + 1}` : ''}</a>`).join('')}</div>` : ''}
      ${it.concepts ? `<ol class="ap-ideas">${it.concepts.map((k) => `<li><b>${esc(k.name)}</b> ${esc(k.idea)}</li>`).join('')}</ol>` : ''}
      ${o?.kind === 'image' ? `${o.refs.length ? `<div class="mk-used" style="margin:0"><span>ref ที่ใช้</span>${o.refs.map((r) => `<a ${r.url ? `href="${esc(r.url)}" target="_blank" rel="noopener"` : ''} title="${esc(r.why || r.by)}"><img src="${r.data}" alt="${esc(r.why || r.by || 'ภาพอ้างอิง')}"></a>`).join('')}</div>` : ''}<div class="ap-out">${o.variations.map((v, i) => `<div data-v="${i}"><button type="button" data-act="open" data-i="${i}"><canvas></canvas>${esc(v.style_name)}</button>${v.verdict ? `<p class="panel-note">ยังไม่ผ่านการตรวจ: ${esc(v.verdict)}</p>` : ''}${v.photo ? window.Taste.row(v) : ''}</div>`).join('')}</div>` : ''}
      ${o?.kind === 'video' ? `<div class="ap-film">${o.scenes.map((s, i) => (o.images[i] ? `<img src="${o.images[i]}" alt="ฉากที่ ${i + 1}: ${esc(s.visual)}">` : '<span></span>')).join('')}</div>` : ''}
      ${o ? `<div class="ck-kit">${Kit.checks(Kit.review(o, facts(it.c)))}${Kit.block('แคปชันพร้อมโพสต์', o.kind === 'image' ? o.brief?.caption : o.caption)}${Kit.block('คำถามที่ลูกค้าน่าจะถาม', Kit.faqText((o.kind === 'image' ? o.brief : o.plan)?.faq))}</div>` : ''}
      <details><summary>Reference</summary><ul class="ap-refs">${links(it.c)}</ul></details>`;
    if (o?.kind === 'image') { const pages = await window.Mockup.pages(o); el.querySelectorAll('canvas').forEach((c, i) => window.Compose.draw(c, pages[i], o.fields.ratio, 0.45)); }
  }
  function drawHead() {
    $('[data-run]').hidden = !run;
    $('.ap-drop').classList.toggle('busy', Boolean(run));
    $('[data-file]').disabled = running;
    if (!run) return;
    const done = run.items.filter((x) => x.status === 'done').length, left = run.items.some(isLeft);
    $('[data-title]').textContent = `${run.file} เสร็จ ${done} จาก ${run.items.length} งาน`;
    $('[data-bar]').style.width = `${(done / run.items.length) * 100}%`;
    $('[data-stop]').hidden = !running && !timer; $('[data-stop]').disabled = stopping; $('[data-stop]').textContent = running ? 'หยุดหลังงานนี้' : 'ไม่ต้องรอทำต่อ';
    $('[data-go]').hidden = running || !left; $('[data-go]').textContent = done ? 'ทำต่อ' : 'ทำทุกงาน';
    $('[data-zip]').hidden = running || !run.items.some((x) => x.out);
    $('[data-issues]').hidden = !run.issues.length;
    $('[data-issues] summary').textContent = `ข้อสังเกตในไฟล์ ${run.issues.length} จุด`;
    $('[data-issues] ul').innerHTML = run.issues.map((x) => `<li>${esc(x)}</li>`).join('');
  }
  function drawAll() {
    drawHead();
    if (!run) return;
    $('[data-list]').innerHTML = run.items.map((it) => `<article class="card ap-item" data-n="${it.n}"></article>`).join('');
    run.items.forEach(paint);
    drawThemes();
  }

  const isLeft = (x) => x.status === 'wait' || x.status === 'error';
  async function think(it, tell) {
    tell('กำลังคิดคอนเซ็ปต์');
    const d = await window.studioAI({ step: 'concepts', brand: brandOf(it.c), examples: Kit.pick(`${it.c.title} ${it.c.need}`).map((w) => w.id), topic: `หัวข้อ: ${it.c.title}\nเป้าหมาย: ${it.c.objective || '-'}\nรายละเอียด: ${it.c.need || '-'}\nห้ามซ้ำกับไอเดียเหล่านี้: ${(it.concepts || []).map((k) => k.name).join(' / ') || '-'}` });
    return d.concepts.slice(0, 3);
  }
  const asOrder = (list) => `ทำ ${list.length} แบบ แบบละ 1 คอนเซ็ปต์ตามลำดับนี้ และใช้ชื่อคอนเซ็ปต์เป็น style_name ${list.map((k, i) => `${i + 1}) ${k.name}: ${k.idea} พาดหัว "${k.headline}" ข้อความรอง "${k.sub}" ภาพ: ${String(k.visual).slice(0, 500)}`).join(' ')}`;

  async function work(list, front) {
    if (run.opts.review === undefined) Object.assign(run.opts, { review: true, ratio: '4:5', count: Math.max(3, run.opts.count || 0) }); // ไฟล์ที่เปิดค้างจากรุ่นก่อน ใช้ค่าเริ่มต้นใหม่
    list.forEach((it) => { if (it.status !== 'doing' && !queue.includes(it)) it.text = 'รอคิว'; });
    const add = list.filter((it) => it.status !== 'doing');
    add.forEach((it) => { if (queue.includes(it)) queue.splice(queue.indexOf(it), 1); });
    if (front) queue.unshift(...add); else queue.push(...add);
    if (running) { add.forEach((it) => { it.text = 'ทำเป็นงานถัดไป'; paint(it); }); return; }
    running = true; quiet(); hold(); // กดหยุดไว้ตั้งแต่ตอนอ่านไฟล์ก็ต้องหยุด
    window.Brands.toolsTouched = true;
    workers ||= { still: window.createMockup(false), video: window.createStoryboard(false) };
    let bad = 0, why = '';
    drawAll();
    while (queue.length && !stopping) {
      const it = queue.shift(), old = it.out;
      const half = it.status === 'error' && !it.anew ? old : null;
      it.anew = false;
      it.status = 'doing'; it.out = half; it.text = '';
      say(`กำลังทำงานที่ ${it.n + 1} จาก ${run.items.length} เปิดแท็บนี้ค้างไว้ได้เลย`);
      await paint(it); drawHead();
      const tell = (t) => { it.text = t; const p = card(it)?.querySelector('[data-text]'); if (p) p.textContent = t; };
      try {
        const c = whole(it);
        const fresh = it.still && !half && it.mode === 'concepts' ? await think(it, tell) : null;
        const out = it.still
          ? await workers.still.auto(c, { ...run.opts, lock: false, ratio: /story|สตอรี่/i.test(it.c.format) ? '9:16' : run.opts.ratio, ...(fresh ? { count: fresh.length, extra: asOrder(fresh) } : {}) }, tell, half)
          : await workers.video.auto(c, run.opts, tell, half);
        const pics = out.kind === 'image' ? out.variations.filter((v) => v.photo).length : out.images.filter(Boolean).length;
        if (out.kind === 'image' && !pics && old && !half) throw new Error(out.variations[0]?.error || 'สร้างภาพไม่สำเร็จ');
        const short = pics < (out.scenes || out.variations).length;
        if (short && out.kind === 'image') out.note = `ยังขาดภาพ ${out.variations.length - pics} แบบ: ${out.variations.find((v) => !v.photo).error}`;
        it.out = out; if (!half) it.concepts = fresh; it.status = short ? 'error' : 'done'; it.text = out.note || '';
        bad = short ? bad + 1 : 0; if (short) why = out.note;
        const cal = window.Calendar.get(it.c.calId);
        if (!short && cal && ['planned', 'in_progress'].includes(cal.status)) window.Calendar.update(cal.id, { status: 'review' });
        it.canva = null;
        if (!short && run.opts.canva !== false && await window.Canva.ready()) await toCanva(it, tell).catch((e) => { it.text = `งานเสร็จแล้ว แต่ส่งเข้า Canva ไม่ได้: ${e.message}`; });
      } catch (e) { it.out = old; it.status = old && !half && it.still ? 'done' : 'error'; it.text = `ยังทำไม่สำเร็จ: ${e.message}`; bad++; why = e.message; } // ของเดิมที่ทำไว้ไม่หาย
      await saveItem(it); await paint(it); drawHead();
      if (bad >= 2) break; // ล้มเหลวติดกัน มักเป็นโควตาหมด ไม่ฝืนทำต่อให้เสียโควตาส่วนอื่น
    }
    const paused = stopping;
    if (paused) { run.go = false; saveHead(); }
    queue.splice(0).forEach((it) => { it.text = ''; });
    running = stopping = false;
    drawAll();
    const left = run.items.filter((x) => x.status !== 'done').length;
    say([bad >= 2 ? `หยุดไว้ก่อนเพราะสร้างไม่สำเร็จติดกัน 2 งาน (${why}) กดทำต่อเมื่อพร้อม` : paused ? `หยุดแล้ว เหลือ ${left} งาน` : left ? `เหลือ ${left} งาน กดทำต่อเพื่อให้ระบบทำจนครบ` : bad ? `ทำใหม่ไม่สำเร็จ ผลเดิมยังอยู่ (${why})` : 'เสร็จทุกงานแล้ว งานในปฏิทินอยู่ในสถานะรอตรวจ', saveFailed ? 'เบราว์เซอร์เก็บผลไว้ไม่ได้ ดาวน์โหลดก่อนปิดหน้านี้' : ''].filter(Boolean).join(' '));
    if (!run.go || paused) return free();
    if (left) return again(why);
    tries = 0; free();
    if (run.opts.save === false || run.saved) return;
    try { await zip(); run.saved = true; saveHead(); say('เสร็จทุกงานและดาวน์โหลดให้แล้ว แยกโฟลเดอร์ตามงาน'); } catch (e) { say(`เสร็จทุกงานแล้ว แต่ดาวน์โหลดเองไม่ได้ (${e.message}) กดดาวน์โหลดทั้งหมด`); }
  }

  // โควตาหมดหรือเน็ตสะดุด: รอแล้วทำต่อเอง ห่างขึ้นเรื่อย ๆ จนถึงครั้งละชั่วโมง รวมไม่เกินหนึ่งวัน
  let timer = 0, tries = 0, release = null;
  const quiet = () => { clearTimeout(timer); timer = 0; };
  const LOCK = `mcis-autopilot-${brandId}`;
  // จองไว้แท็บเดียว เปิดหลายแท็บจะได้ไม่ทำซ้ำจนเปลืองโควตา
  function hold() { if (!release && navigator.locks) navigator.locks.request(LOCK, { ifAvailable: true }, (l) => (l ? new Promise((ok) => { release = ok; }) : null)).catch(() => {}); }
  function free() { release?.(); release = null; }
  function again(why) {
    if (/เข้าสู่ระบบ|ไม่มีสิทธิ์|Environment|CF_|KEY/.test(why) || tries >= 26) { free(); return; } // รอไปก็ไม่หาย ต้องให้คนแก้
    const wait = window.Autopilot.WAIT[Math.min(tries++, window.Autopilot.WAIT.length - 1)], at = new Date(Date.now() + wait);
    say(`ยังทำไม่ได้ตอนนี้ (${why}) ระบบจะลองต่อเองเวลา ${at.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} เปิดแท็บนี้ไว้ หรือปิดแล้วเปิดเว็บใหม่ภายหลังก็ทำต่อให้`);
    timer = setTimeout(() => { quiet(); work(run.items.filter(isLeft)); }, wait);
    drawHead();
  }
  // เปิดเว็บใหม่แล้วมีงานค้าง ทำต่อเลย
  async function resume() {
    if (!run?.go || !run.items.some(isLeft)) return;
    for (let i = 0; i < 30; i++) {
      if (window.sb && (await window.sb.auth.getSession()).data.session) break;
      if (i === 29) return;
      await new Promise((ok) => setTimeout(ok, 1000));
    }
    if (running || timer || (navigator.locks && (await navigator.locks.query()).held.some((l) => l.name === LOCK))) return;
    work(run.items.filter(isLeft));
  }

  const NONE = { colors: [], images: [] };
  let filePalette = NONE; // เก็บไว้ใช้ตอนกดหาใหม่ จนกว่าจะปิดหน้า
  const themeOf = (c) => (run.opts.lock ? window.Themes.get(brandOf(c)) : null);
  const whole = (it) => { const t = themeOf(it.c); return { ...it.c, brand: brandOf(it.c), theme: t && { colors: t.colors, font: t.font || '', logo: t.useLogo ? t.logo : '' } }; };
  // หาสีครั้งเดียวต่อแบรนด์แล้วจำไว้ หาไม่เจอก็ทำงานต่อโดยให้ AI เลือกสี
  async function findThemes(file, only, again) {
    for (const b of only || run.brands.slice(0, 6)) {
      if (!again && (window.Themes.known(b.name) || window.Themes.missed(b.name))) continue; // มีในคลังแล้ว ไม่ต้องค้น
      say(`กำลังหาสีของแบรนด์ ${b.name}`);
      try { await window.Themes.find(b, file, again); b.note = ''; } catch (e) { b.note = e.message; }
      drawThemes();
    }
  }
  function drawThemes() {
    $('[data-themes]').innerHTML = run?.opts.lock ? run.brands.map((b) => window.Themes.row(b.name, { note: b.note, find: true, busy: running })).join('') : '';
  }
  // เปลี่ยนสีและโลโก้ให้งานที่ทำเสร็จแล้วด้วย
  window.addEventListener('brandtheme', ({ detail: { name, before, after } }) => {
    if (!run?.opts.lock || !run.brands.some((b) => b.name === name)) return;
    drawThemes();
    run.items.filter((it) => it.still && it.out && brandOf(it.c) === name).forEach((it) => {
      if (!after) return paint(it);
      window.Themes.apply(it.out.variations, before, after);
      it.out.theme = { ...it.out.theme, colors: after.colors, logo: window.Themes.markOf(after) };
      saveItem(it); paint(it);
    });
  });

  async function start(file) {
    if (!file || running) return;
    if (run?.items.some((x) => x.out) && !run.saved && !window.confirm('ผลงานของไฟล์เดิมในหน้านี้จะถูกแทนที่ ดาวน์โหลดเก็บไว้แล้วหรือยัง กดตกลงเพื่อเริ่มไฟล์ใหม่')) return;
    running = true; quiet(); tries = 0; drawHead();
    say('กำลังอ่านไฟล์และแยกงาน');
    try {
      const plan = await window.Storyboard.readPlan(file);
      await clear(brandId).catch(() => {});
      opened.clear();
      // งานที่ AI ไม่ได้บอกแบรนด์: ใช้แบรนด์เดียวของไฟล์ หรือชื่อที่ระบบรู้จัก
      plan.contents.forEach((c) => { c.brand ||= plan.brands.length === 1 ? plan.brands[0].name : window.Themes.nameIn(`${c.title} ${c.need} ${c.project}`) || window.Themes.nameIn(file.name); });
      const cal = window.Calendar.addMany(plan.contents);
      const all = window.Calendar.all(), hint = (plan.contents.map((c) => `${c.project} ${c.date}`).join(' ').match(/(20\d{2}|25\d{2})/) || [])[1];
      const dateOf = (c) => window.Calendar.parseDate(c.date, `${c.project || ''} ${hint || ''}`);
      run = {
        file: file.name, issues: plan.issues,
        brands: [...new Set(plan.contents.map(brandOf))].filter((n) => n !== 'แบรนด์ของฉัน').map((name) => ({ name, query: plan.brands.find((b) => brandOf({ brand: b.name }) === name)?.logo_query || '', about: plan.contents.filter((c) => brandOf(c) === name).slice(0, 4).map((c) => `${c.title}: ${c.need}`).join('\n'), note: '' })),
        opts: { ratio: opt('ratio'), count: Number(opt('count')), duration: opt('duration'), lock: opt('lock'), board: opt('board'), label: opt('label'), review: opt('review'), save: opt('save'), canva: opt('canva') },
        go: opt('start'), saved: false,
        items: plan.contents.map((c, n) => ({ n, still: isStill(c.format), mode: 'auto', concepts: null, status: 'wait', text: '', out: null, c: { ...c, calId: all.find((x) => x.title === String(c.title).trim() && x.date === dateOf(c))?.id || '' } }))
      };
      if (!run.brands.length) run.issues.push('ไม่พบชื่อแบรนด์ในไฟล์ สีจึงเป็นสีที่ AI เลือกเอง ใส่ชื่อแบรนด์ในไฟล์หรือตั้งชื่อในหน้าแบรนด์ลูกค้า');
      if (cal.undated) run.issues.push(`${cal.undated} งานไม่มีวันที่ อยู่ในช่องยังไม่กำหนดวันของปฏิทิน`);
      drawAll();
      if (run.opts.lock) { filePalette = await window.Themes.fromFile(file, plan.pageImages).catch(() => NONE); await findThemes(filePalette); }
      await saveHead();
      await Promise.all(run.items.map(saveItem));
      running = false;
      if (opt('start')) await work(run.items); else { stopping = false; drawAll(); say(`แยกได้ ${run.items.length} งาน เลือกปุ่มในงานที่ต้องการ หรือกดทำทุกงาน`); }
    } catch (e) { running = stopping = false; drawHead(); say(e.message); }
  }

  const safe = (t) => String(t).replace(/[^\p{L}\p{M}\p{N}]+/gu, '_').slice(0, 50);
  const toPptx = async (o) => (o.kind === 'image' ? window.Compose.pptx(await window.Mockup.pages(o), o.fields.ratio) : (workers ||= { still: window.createMockup(false), video: window.createStoryboard(false) }).video.file(o));
  async function toCanva(it, tell) {
    const o = it.out, note = it.text;
    tell('กำลังส่งเข้า Canva');
    // ใบแรกที่เป็นโฆษณาทั้งใบแยกชิ้นให้ด้วย ที่เหลือส่งเป็นภาพเพื่อไม่ให้เปลืองเครดิต
    const best = o.kind === 'image' ? o.variations.findIndex((v) => v.layout === 'ready' && v.photo) : -1;
    const split = best < 0 ? '' : await window.Mockup.layered(o, best, it.c.title).catch(() => '');
    it.canva = o.kind === 'image'
      ? await window.Canva.send(await window.Mockup.pages(o), it.c.title, (pages) => window.Compose.pptx(pages, o.fields.ratio))
      : await window.Canva.send([o], it.c.title, () => toPptx(o));
    if (split) it.canva = [split, ...it.canva];
    it.text = note;
  }
  const give = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
  async function zip() {
    if (!window.JSZip) await new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'; s.onload = ok; s.onerror = () => fail(new Error('โหลดตัวรวมไฟล์ไม่ได้')); document.head.append(s); });
    const z = new window.JSZip();
    for (const it of run.items.filter((x) => x.out)) {
      say(`กำลังรวมไฟล์งานที่ ${it.n + 1}`);
      const name = `${String(it.n + 1).padStart(2, '0')}_${safe(it.c.title)}`;
      z.file(`${name}/${name}.pptx`, await toPptx(it.out));
      if (it.out.kind === 'image') {
        const text = [it.out.brief?.caption, Kit.faqText(it.out.brief?.faq)].filter(Boolean).join('\n\n---\n\n');
        if (text) z.file(`${name}/caption.txt`, text);
        const pages = await window.Mockup.pages(it.out), c = document.createElement('canvas');
        for (let i = 0; i < pages.length; i++) { window.Compose.draw(c, pages[i], it.out.fields.ratio); z.file(`${name}/${name}_${i + 1}.png`, await new Promise((ok) => c.toBlob(ok, 'image/png'))); }
      } else {
        it.out.images.forEach((src, i) => { if (src) z.file(`${name}/scene_${i + 1}.${src.startsWith('data:image/png') ? 'png' : 'jpg'}`, src.split(',')[1], { base64: true }); });
        const text = [it.out.caption, Kit.faqText(it.out.plan?.faq)].filter(Boolean).join('\n\n---\n\n');
        if (text) z.file(`${name}/caption.txt`, text);
      }
    }
    give(await z.generateAsync({ type: 'blob' }), `${safe(run.file.replace(/\.\w+$/, ''))}.zip`);
    say('ดาวน์โหลดแล้ว แยกโฟลเดอร์ตามงาน');
  }

  $('[data-file]').onchange = (e) => { const file = e.target.files[0]; e.target.value = ''; start(file); };
  const drop = $('.ap-drop');
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); start(e.dataTransfer.files[0]); };
  $('[data-stop]').onclick = () => { if (running) stopping = true; else { quiet(); free(); run.go = false; saveHead(); say('หยุดรอแล้ว กดทำต่อเมื่อพร้อม'); } drawHead(); };
  $('[data-themes]').onchange = async (e) => { const t = await window.Themes.edit(e); if (t && !running) say(t); };
  $('[data-themes]').onclick = async (e) => {
    if (!e.target.closest('[data-find]')) return window.Themes.edit(e);
    if (running) return;
    const b = run.brands.find((x) => x.name === e.target.closest('[data-brand]').dataset.brand);
    e.target.disabled = true;
    await findThemes(filePalette, [b], true);
    saveHead(); drawThemes(); say(b.note || `จำสีและโลโก้ของ ${b.name} ไว้แล้ว`);
  };
  $('[data-go]').onclick = () => { run.go = true; tries = 0; saveHead(); work(run.items.filter(isLeft)); };
  $('[data-zip]').onclick = async (e) => { e.target.disabled = true; try { await zip(); } catch (err) { say(err.message); } e.target.disabled = false; };
  $('[data-list]').onclick = async (e) => {
    const link = e.target.closest('[data-url]');
    if (link) { try { await navigator.clipboard.writeText(link.dataset.url); link.textContent = 'คัดลอกแล้ว'; } catch { link.textContent = 'คัดลอกไม่ได้'; } return; }
    const cell = e.target.closest('[data-v]');
    if (cell && e.target.closest('.taste')) {
      const it = run.items[cell.closest('[data-n]').dataset.n], t = window.Taste.click(e, it.out?.variations?.[cell.dataset.v]);
      if (t) { if (!running) say(t); saveItem(it); }
      return;
    }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const it = run.items[b.closest('[data-n]').dataset.n];
    if (b.dataset.act === 'auto' || b.dataset.act === 'concepts') { it.mode = b.dataset.act; it.anew = b.dataset.act === 'concepts'; return work([it], true); }
    if (b.dataset.act === 'pptx') { try { give(await toPptx(it.out), `${safe(it.c.title)}.pptx`); } catch (err) { say(err.message); } return; }
    if (b.dataset.act === 'canva') {
      b.disabled = true;
      const old = it.text;
      try { await toCanva(it, (t) => { b.textContent = t; }); it.text = old; await saveItem(it); } catch (err) { it.text = old; say(err.message); }
      return paint(it);
    }
    if (!it.out) return window.openMockup(whole(it));
    opened.add(it);
    if (it.still) window.Mockup.open(it.out, b.dataset.i ? Number(b.dataset.i) : undefined); else window.Storyboard.open(it.out);
  };
  window.addEventListener('beforeunload', (e) => { if (running) e.preventDefault(); });

  document.getElementById('homeFile').onchange = (e) => { const file = e.target.files[0]; e.target.value = ''; if (file) { window.goTo('auto'); start(file); } };
  const home = document.querySelector('.home-drop');
  home.ondragover = (e) => { e.preventDefault(); home.classList.add('over'); };
  home.ondragleave = () => home.classList.remove('over');
  home.ondrop = (e) => { e.preventDefault(); home.classList.remove('over'); if (e.dataTransfer.files[0]) { window.goTo('auto'); start(e.dataTransfer.files[0]); } };

  const restored = restore().catch(() => {});
  restored.then(resume).catch(() => {});
  window.Canva.mount($('[data-canva-link]'), say);
  let linked = false;
  window.addEventListener('canvastate', () => { if (linked === window.Canva.on) return; linked = window.Canva.on; run?.items.forEach((it) => { if (it.out && it.status !== 'doing') paint(it); }); });
  window.mountTool('auto', box, () => restored.then(() => {
    window.Canva.check().catch(() => {});
    // งานที่เปิดไปแก้ในหน้าอื่น เก็บฉบับล่าสุดเมื่อกลับมา
    opened.forEach((it) => { if (it.out) saveItem(it); });
    if (running) drawHead(); else drawAll();
  }));
})();
