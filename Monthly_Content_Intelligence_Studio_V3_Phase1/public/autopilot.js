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
  window.Autopilot = { clear };

  let run = null, running = false, stopping = false, saveFailed = false, workers = null;
  const opened = new Set();
  const persist = (rec) => store('readwrite', (s) => s.put(rec)).catch(() => { saveFailed = true; });
  const saveHead = () => persist({ id: `${brandId}:head`, brand: brandId, file: run.file, issues: run.issues, opts: run.opts, total: run.items.length });
  const saveItem = (it) => persist({
    id: `${brandId}:${it.n}`, brand: brandId, n: it.n, c: it.c, still: it.still, status: it.status === 'doing' ? 'wait' : it.status, text: it.text,
    out: it.out?.kind === 'image' ? { ...it.out, variations: it.out.variations.map((v) => ({ ...v, busy: false, photo: v.photo?.src || null })) } : it.out
  });
  async function restore() {
    const list = await store('readonly', (s) => s.index('brand').getAll(brandId));
    const head = list.find((x) => x.id.endsWith(':head'));
    if (!head) return;
    const items = list.filter((x) => x !== head).sort((a, b) => a.n - b.n);
    for (const it of items) if (it.out?.kind === 'image') for (const v of it.out.variations) if (v.photo) v.photo = await window.Refs.decode(v.photo).catch(() => null);
    run = { file: head.file, issues: head.issues, opts: head.opts, items };
  }

  const box = document.createElement('div');
  box.innerHTML = `
    <label class="card drop ap-drop"><b>วางไฟล์แผนที่นี่ หรือกดเพื่อเลือกไฟล์</b><span class="panel-note">PowerPoint, PDF, Word, Excel, CSV, ข้อความ หรือรูปถ่ายแผน เลือกไฟล์แล้วระบบเริ่มทำทันที</span><input type="file" accept=".pptx,.pdf,.docx,.xlsx,.xls,.csv,.txt,.md,image/png,image/jpeg,image/webp" data-file></label>
    <details class="ap-set"><summary>ตั้งค่า</summary><div class="mk-opts" style="margin-top:8px">
      <label class="tool-label">ขนาดภาพนิ่ง<select class="field" data-o="ratio"><option value="1:1">จัตุรัส 1:1</option><option value="4:5">ฟีดแนวตั้ง 4:5</option><option value="9:16">สตอรี่ 9:16</option><option value="16:9">แนวนอน 16:9</option></select></label>
      <label class="tool-label">ภาพนิ่งงานละ<select class="field" data-o="count"><option value="1">1 แบบ</option><option value="2" selected>2 แบบ</option><option value="4">4 แบบ</option></select></label>
      <label class="tool-label">ความยาวคลิป<select class="field" data-o="duration"><option value="15">15 วินาที</option><option value="30" selected>30 วินาที</option><option value="60">60 วินาที</option></select></label></div>
      <div class="mk-checks" style="margin-top:10px"><label><input type="checkbox" data-o="lock"> ใช้สีและฟอนต์ของแบรนด์ทุกงาน</label><label><input type="checkbox" data-o="board"> ใช้ ref ที่เลือกไว้ในคลังกับทุกงาน แทนการค้นใหม่</label></div></details>
    <p role="status" data-say class="rf-say"></p>
    <div data-run hidden><div class="rf-head"><h2 class="panel-title" data-title></h2><div class="rf-row"><button type="button" class="btn-line" data-stop>หยุดหลังงานนี้</button><button type="button" class="btn-main" data-go>ทำต่อ</button><button type="button" class="btn-main" data-zip>ดาวน์โหลดทั้งหมด</button></div></div>
      <div class="ap-bar"><i data-bar></i></div><details data-issues hidden><summary></summary><ul></ul></details><div class="ap-list" data-list></div></div>`;
  const $ = (q) => box.querySelector(q);
  const say = (t) => { $('[data-say]').textContent = t; };
  const opt = (n) => { const e = $(`[data-o="${n}"]`); return e.type === 'checkbox' ? e.checked : e.value; };

  const card = (it) => $(`[data-n="${it.n}"]`);
  const buttons = (it) => (it.out && it.status !== 'doing' ? `<button type="button" class="btn-line" data-act="open">${it.still ? 'เปิดแก้' : 'เปิดบท'}</button><button type="button" class="btn-line" data-act="pptx">PPTX</button><button type="button" class="link-btn" data-act="redo" ${running ? 'disabled' : ''}>${it.status === 'error' ? 'ทำภาพที่ขาดต่อ' : 'ทำใหม่'}</button>` : it.status === 'error' ? `<button type="button" class="btn-line" data-act="redo" ${running ? 'disabled' : ''}>ลองใหม่</button>` : '');
  async function paint(it) {
    const el = card(it), o = it.out;
    if (!el) return;
    const about = o?.kind === 'image' ? o.brief?.insight : o ? o.caption : it.c.need;
    el.innerHTML = `<div class="rf-row" style="justify-content:space-between"><h3>${esc(it.c.title)}</h3><span class="panel-note">${esc([it.c.date, it.c.format].filter((x) => x && x !== '-').join(' '))}</span></div>
      <p class="panel-note">${esc(about)}</p><p data-text>${esc(it.text)}</p>
      ${o?.kind === 'image' ? `${o.refs.length ? `<div class="mk-used" style="margin:0"><span>ref ที่ใช้</span>${o.refs.map((r) => `<a ${r.url ? `href="${esc(r.url)}" target="_blank" rel="noopener"` : ''} title="${esc(r.why || r.by)}"><img src="${r.data}" alt="${esc(r.why || r.by || 'ภาพอ้างอิง')}"></a>`).join('')}</div>` : ''}<div class="ap-out">${o.variations.map((v, i) => `<button type="button" data-act="open" data-i="${i}"><canvas></canvas>${esc(v.style_name)}</button>`).join('')}</div>` : ''}
      ${o?.kind === 'video' ? `<div class="ap-film">${o.scenes.map((s, i) => (o.images[i] ? `<img src="${o.images[i]}" alt="ฉากที่ ${i + 1}: ${esc(s.visual)}">` : '<span></span>')).join('')}</div>` : ''}
      <div class="rf-row">${buttons(it)}</div>`;
    if (o?.kind === 'image') { const pages = await window.Mockup.pages(o); el.querySelectorAll('canvas').forEach((c, i) => window.Compose.draw(c, pages[i], o.fields.ratio, 0.45)); }
  }
  function drawHead() {
    $('[data-run]').hidden = !run;
    $('.ap-drop').classList.toggle('busy', Boolean(run));
    $('[data-file]').disabled = running;
    if (!run) return;
    const done = run.items.filter((x) => x.status === 'done').length, left = run.items.some((x) => x.status === 'wait' || x.status === 'error');
    $('[data-title]').textContent = `${run.file} เสร็จ ${done} จาก ${run.items.length} งาน`;
    $('[data-bar]').style.width = `${(done / run.items.length) * 100}%`;
    $('[data-stop]').hidden = !running; $('[data-stop]').disabled = stopping;
    $('[data-go]').hidden = running || !left;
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
  }

  async function work(only) {
    if (running) return;
    running = true; stopping = false;
    window.Brands.toolsTouched = true;
    workers ||= { still: window.createMockup(false), video: window.createStoryboard(false) };
    const queue = only || run.items.filter((x) => x.status === 'wait' || x.status === 'error');
    let bad = 0, why = '';
    drawAll();
    for (const it of queue) {
      if (stopping) break;
      const half = it.status === 'error' && !it.still ? it.out : null;
      it.status = 'doing'; it.out = half; it.text = '';
      say(`กำลังทำงานที่ ${it.n + 1} จาก ${run.items.length} เปิดแท็บนี้ค้างไว้ได้เลย`);
      await paint(it); drawHead();
      const tell = (t) => { it.text = t; const p = card(it)?.querySelector('[data-text]'); if (p) p.textContent = t; };
      try {
        const c = { ...it.c, brand: window.Brands.active().name };
        const out = it.still
          ? await workers.still.auto(c, { ...run.opts, ratio: /story|สตอรี่/i.test(it.c.format) ? '9:16' : run.opts.ratio }, tell)
          : await workers.video.auto(c, run.opts, tell, half);
        const pics = out.kind === 'image' ? out.variations.filter((v) => v.photo).length : out.images.filter(Boolean).length;
        if (out.kind === 'image' && !pics) throw new Error(out.variations[0]?.error || 'สร้างภาพไม่สำเร็จ');
        const short = out.kind === 'video' && pics < out.scenes.length;
        it.out = out; it.status = short ? 'error' : 'done'; it.text = out.note || '';
        bad = short ? bad + 1 : 0; if (short) why = out.note;
        const cal = window.Calendar.get(it.c.calId);
        if (!short && cal && ['planned', 'in_progress'].includes(cal.status)) window.Calendar.update(cal.id, { status: 'review' });
      } catch (e) { it.status = 'error'; it.text = `ยังทำไม่สำเร็จ: ${e.message}`; bad++; why = e.message; }
      await saveItem(it); await paint(it); drawHead();
      if (bad >= 2) break; // ล้มเหลวติดกัน มักเป็นโควตาหมด ไม่ฝืนทำต่อให้เสียโควตาส่วนอื่น
    }
    const paused = stopping;
    running = stopping = false;
    drawAll();
    const left = run.items.filter((x) => x.status !== 'done').length;
    say([bad >= 2 ? `หยุดไว้ก่อนเพราะสร้างไม่สำเร็จติดกัน 2 งาน (${why}) กดทำต่อเมื่อพร้อม` : paused && left ? `หยุดแล้ว เหลือ ${left} งาน` : left ? `ทำครบแล้ว แต่มี ${left} งานที่ยังไม่สำเร็จ กดทำต่อเพื่อลองใหม่` : 'เสร็จทุกงานแล้ว งานในปฏิทินอยู่ในสถานะรอตรวจ', saveFailed ? 'เบราว์เซอร์เก็บผลไว้ไม่ได้ ดาวน์โหลดก่อนปิดหน้านี้' : ''].filter(Boolean).join(' '));
  }

  async function start(file) {
    if (!file || running) return;
    if (run?.items.some((x) => x.out) && !window.confirm('ผลงานของไฟล์เดิมในหน้านี้จะถูกแทนที่ ดาวน์โหลดเก็บไว้แล้วหรือยัง กดตกลงเพื่อเริ่มไฟล์ใหม่')) return;
    running = true; drawHead();
    say('กำลังอ่านไฟล์และแยกงาน');
    try {
      const plan = await window.Storyboard.readPlan(file);
      await clear(brandId).catch(() => {});
      opened.clear();
      const cal = window.Calendar.addMany(plan.contents);
      const all = window.Calendar.all(), hint = (plan.contents.map((c) => `${c.project} ${c.date}`).join(' ').match(/(20\d{2}|25\d{2})/) || [])[1];
      const dateOf = (c) => window.Calendar.parseDate(c.date, `${c.project || ''} ${hint || ''}`);
      run = {
        file: file.name, issues: plan.issues,
        opts: { ratio: opt('ratio'), count: Number(opt('count')), duration: opt('duration'), lock: opt('lock'), board: opt('board') },
        items: plan.contents.map((c, n) => ({ n, still: isStill(c.format), status: 'wait', text: 'รอคิว', out: null, c: { ...c, calId: all.find((x) => x.title === String(c.title).trim() && x.date === dateOf(c))?.id || '' } }))
      };
      if (cal.undated) run.issues.push(`${cal.undated} งานไม่มีวันที่ อยู่ในช่องยังไม่กำหนดวันของปฏิทิน`);
      await saveHead();
      await Promise.all(run.items.map(saveItem));
      running = false;
      await work();
    } catch (e) { running = false; drawHead(); say(e.message); }
  }

  const safe = (t) => String(t).replace(/[^\p{L}\p{M}\p{N}]+/gu, '_').slice(0, 50);
  const toPptx = async (o) => (o.kind === 'image' ? window.Compose.pptx(await window.Mockup.pages(o), o.fields.ratio) : (workers ||= { still: window.createMockup(false), video: window.createStoryboard(false) }).video.file(o));
  const give = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
  async function zip() {
    if (!window.JSZip) await new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'; s.onload = ok; s.onerror = () => fail(new Error('โหลดตัวรวมไฟล์ไม่ได้')); document.head.append(s); });
    const z = new window.JSZip();
    for (const it of run.items.filter((x) => x.out)) {
      say(`กำลังรวมไฟล์งานที่ ${it.n + 1}`);
      const name = `${String(it.n + 1).padStart(2, '0')}_${safe(it.c.title)}`;
      z.file(`${name}/${name}.pptx`, await toPptx(it.out));
      if (it.out.kind === 'image') {
        const pages = await window.Mockup.pages(it.out), c = document.createElement('canvas');
        for (let i = 0; i < pages.length; i++) { window.Compose.draw(c, pages[i], it.out.fields.ratio); z.file(`${name}/${name}_${i + 1}.png`, await new Promise((ok) => c.toBlob(ok, 'image/png'))); }
      } else {
        it.out.images.forEach((src, i) => { if (src) z.file(`${name}/scene_${i + 1}.${src.startsWith('data:image/png') ? 'png' : 'jpg'}`, src.split(',')[1], { base64: true }); });
        if (it.out.caption) z.file(`${name}/caption.txt`, it.out.caption);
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
  $('[data-stop]').onclick = () => { stopping = true; drawHead(); };
  $('[data-go]').onclick = () => work();
  $('[data-zip]').onclick = async (e) => { e.target.disabled = true; try { await zip(); } catch (err) { say(err.message); } e.target.disabled = false; };
  $('[data-list]').onclick = async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const it = run.items[b.closest('[data-n]').dataset.n];
    if (b.dataset.act === 'redo') return work([it]);
    if (b.dataset.act === 'pptx') { try { give(await toPptx(it.out), `${safe(it.c.title)}.pptx`); } catch (err) { say(err.message); } return; }
    opened.add(it);
    if (it.still) window.Mockup.open(it.out, b.dataset.i ? Number(b.dataset.i) : undefined); else window.Storyboard.open(it.out);
  };
  window.addEventListener('beforeunload', (e) => { if (running) e.preventDefault(); });

  const restored = restore().catch(() => {});
  window.mountTool('auto', box, () => restored.then(() => {
    // งานที่เปิดไปแก้ในหน้าอื่น เก็บฉบับล่าสุดเมื่อกลับมา
    opened.forEach((it) => { if (it.out) saveItem(it); });
    if (running) drawHead(); else drawAll();
  }));
})();
