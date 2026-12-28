// คลังภาพอ้างอิง: หาภาพจากอินเทอร์เน็ต เก็บแยกตามแบรนด์ แล้วส่งต่อให้ Mockup กับ Storyboard
(() => {
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const brandId = window.Brands.active().id;
  const MAX_USE = 4; // จำนวนภาพที่ AI รับได้ต่อครั้ง

  // ภาพเก็บใน IndexedDB เพราะ LocalStorage เล็กเกินไป
  const db = new Promise((ok, fail) => {
    const r = indexedDB.open('mcis_refs', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('refs', { keyPath: 'id' }).createIndex('brand', 'brand');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  db.catch(() => {});
  const store = async (mode, job) => {
    const tx = (await db).transaction('refs', mode);
    const req = job(tx.objectStore('refs'));
    return new Promise((ok, fail) => { tx.oncomplete = () => ok(req?.result); tx.onerror = tx.onabort = () => fail(tx.error); });
  };
  let board = [];
  const ready = store('readonly', (s) => s.index('brand').getAll(brandId)).then((list) => { board = list.sort((a, b) => b.at - a.at); }).catch(() => {});

  const token = async () => {
    const session = window.sb && (await window.sb.auth.getSession()).data.session;
    if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
    return { Authorization: `Bearer ${session.access_token}` };
  };
  const decode = (src) => new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => fail(new Error('เปิดภาพไม่ได้')); im.src = src; });
  const shrink = (im, max = 511) => {
    const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.84);
  };
  const cache = new Map();
  // แปลงภาพจากเว็บให้หน้าเว็บอ่านพิกเซลได้ (ผ่าน /api/refs?img=)
  async function load(src) {
    if (cache.has(src)) return cache.get(src);
    let blobUrl = src;
    if (/^https:/.test(src)) {
      // Openverse เปิดให้หน้าเว็บอ่านภาพได้ตรง แหล่งอื่นต้องผ่านเซิร์ฟเวอร์
      const r = src.startsWith('https://api.openverse.org/') ? await fetch(src) : await fetch(`/api/refs?img=${encodeURIComponent(src)}`, { headers: await token() });
      if (!r.ok) throw new Error('เปิดภาพต้นทางไม่ได้');
      blobUrl = URL.createObjectURL(await r.blob());
    }
    const data = shrink(await decode(blobUrl));
    if (blobUrl !== src) URL.revokeObjectURL(blobUrl);
    cache.set(src, data);
    return data;
  }

  const WHY = { missing: 'ยังไม่ได้ตั้งคีย์ SerpApi', quota: 'โควตา SerpApi หมด', key: 'คีย์ SerpApi ไม่ถูกต้อง', failed: 'ค้น Google ไม่สำเร็จ' };
  // Openverse ไม่ต้องใช้คีย์ แต่จำกัดจำนวนครั้งต่อ IP จึงเรียกจากเบราว์เซอร์ และค้นคำเดียวต่อครั้ง
  async function openverse(word) {
    const r = await fetch(`https://api.openverse.org/v1/images/?${new URLSearchParams({ q: word, page_size: 20 })}`).catch(() => null);
    if (r?.status === 429) throw new Error('ค้น Openverse ครบจำนวนที่ให้ฟรีแล้ว ลองใหม่ภายหลัง');
    if (!r?.ok) throw new Error('ค้น Openverse ไม่สำเร็จ');
    return ((await r.json()).results || []).filter((p) => p.thumbnail).map((p) => ({ src: p.thumbnail, url: p.foreign_landing_url || '', by: `${String(p.title || 'Ref').slice(0, 48)} (${[p.creator, p.license && `CC ${p.license.toUpperCase()}`].filter(Boolean).join(', ')} / Openverse)` }));
  }
  // คืน photos พร้อม note เมื่อต้องสลับแหล่งค้น ค่าเริ่มต้นใช้ 2 คำค้น เพื่อประหยัดโควตา
  async function search(words, max = 2, { only = '' } = {}) {
    const headers = await token();
    const lists = await Promise.allSettled(words.slice(0, max).map(async (w) => {
      const r = await fetch(`/api/refs?q=${encodeURIComponent(w)}`, { headers });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error || 'ค้นภาพไม่สำเร็จ');
      return out;
    }));
    const good = lists.filter((l) => l.status === 'fulfilled').map((l) => l.value);
    if (!good.length) throw lists[0]?.reason || new Error('ค้นภาพไม่สำเร็จ');
    const found = good.map((g) => g.photos || []);
    let note = '';
    if (!found.some((l) => l.length)) {
      const why = WHY[good[0].google] || 'Google ไม่พบภาพ';
      if (only === 'google') throw new Error(why);
      try { found.push(await openverse(words[0])); note = `ค้นจาก Openverse แทน เพราะ${why}`; } catch (e) { throw new Error(`${why} และ${e.message}`); }
    }
    const photos = [];
    for (let n = 0; n < 24; n++) for (const l of found) if (l[n] && !photos.some((p) => p.src === l[n].src)) photos.push(l[n]);
    return { photos: photos.slice(0, 32), note };
  }

  // รวมภาพเป็นแผ่นเดียวติดหมายเลข ให้ AI ดูครั้งเดียว
  function sheet(got) {
    const cols = 4, s = 260, c = document.createElement('canvas');
    c.width = cols * s; c.height = Math.ceil(got.length / cols) * s;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    got.forEach((p, i) => {
      const x = (i % cols) * s, y = Math.floor(i / cols) * s, k = Math.min((s - 10) / p.im.width, (s - 10) / p.im.height);
      g.drawImage(p.im, x + (s - p.im.width * k) / 2, y + (s - p.im.height * k) / 2, p.im.width * k, p.im.height * k);
      g.fillStyle = '#000'; g.fillRect(x, y, 46, 38); g.fillStyle = '#fff'; g.font = '700 26px sans-serif'; g.fillText(String(i + 1), x + 8, y + 28);
    });
    return c.toDataURL('image/jpeg', 0.85).split(',')[1];
  }
  async function pick(photos, { topic, insight = '' }) {
    const got = (await Promise.allSettled(photos.slice(0, 16).map(async (p) => { const data = await load(p.src); return { ...p, data, im: await decode(data) }; }))).filter((x) => x.status === 'fulfilled').map((x) => x.value);
    if (!got.length) throw new Error('เปิดภาพที่ค้นมาไม่ได้');
    const d = await window.studioAI({ step: 'read_refs', brand: window.Brands.active().name, topic, insight, count: got.length, refs: [sheet(got)] });
    const seen = new Set();
    const picks = d.picks.filter((p) => got[p.n - 1] && !seen.has(p.n) && seen.add(p.n)).slice(0, MAX_USE).map((p) => ({ src: got[p.n - 1].src, url: got[p.n - 1].url, by: got[p.n - 1].by, data: got[p.n - 1].data, why: p.why }));
    if (!picks.length) throw new Error('AI เลือกภาพไม่ได้');
    return { look: d.look, picks };
  }

  const changed = () => { if (!box.closest('.hidden')) draw(); window.dispatchEvent(new Event('refschanged')); };
  async function keep(p) {
    await ready;
    if (p.src && board.some((x) => x.src === p.src)) return;
    const item = { id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, brand: brandId, at: Date.now(), src: p.src?.startsWith('https:') ? p.src : '', url: /^https?:/.test(p.url || '') ? p.url : '', by: p.by || '', why: p.why || '', data: p.data || await load(p.src), on: board.filter((x) => x.on).length < MAX_USE };
    await store('readwrite', (s) => s.put(item));
    board.unshift(item);
    changed();
  }
  async function drop(id) { await store('readwrite', (s) => s.delete(id)); board = board.filter((x) => x.id !== id); changed(); }
  async function toggle(id) {
    const it = board.find((x) => x.id === id);
    if (!it) return;
    if (!it.on && board.filter((x) => x.on).length >= MAX_USE) return say(`ใช้พร้อมกันได้ ${MAX_USE} ภาพ เอาภาพอื่นออกก่อน`);
    it.on = !it.on;
    await store('readwrite', (s) => s.put(it));
    changed();
  }

  window.Refs = {
    ready, search, pick, sheet, load, decode, keep,
    chosen: () => board.filter((x) => x.on),
    clear: async (id) => { const list = await store('readonly', (s) => s.index('brand').getAllKeys(id)); await store('readwrite', (s) => { list.forEach((k) => s.delete(k)); }); }
  };

  // หน้าเว็บ
  const box = document.createElement('div');
  box.innerHTML = `
    <div class="card p-5 rf-find">
      <label class="tool-label">อยากได้ ref สำหรับงานอะไร<textarea data-topic rows="2" class="field" placeholder="เช่น โปรกาแฟดริปแก้วแรกของวัน อยากได้โทนอบอุ่น"></textarea></label>
      <div class="rf-row"><button type="button" class="btn-main" data-auto-find>ให้ AI หาให้</button><span class="panel-note">AI คิดคำค้น ค้นภาพ แล้วเลือกภาพที่ใช้ได้พร้อมบอกเหตุผล</span></div>
      <form class="rf-row" data-manual><input data-q class="field" aria-label="คำค้น คั่นด้วย ," placeholder="หรือพิมพ์คำค้นเอง คั่นด้วย , เช่น coffee poster, warm morning light"><button class="btn-line">ค้นหา</button></form>
      <p class="panel-note rf-ext">ค้นต่อใน Chrome ของคุณ <span data-ext></span></p>
      <p class="panel-note">เจอภาพที่ชอบในเว็บอื่น ให้คลิกขวาที่ภาพ เลือกคัดลอกรูปภาพ แล้วกลับมากด Ctrl+V ในหน้านี้ หรือ <label class="link-btn rf-up">เลือกไฟล์จากเครื่อง<input type="file" accept="image/*" multiple data-up></label></p>
    </div>
    <p role="status" data-say class="rf-say"></p>
    <section><div class="rf-head"><h2 class="panel-title">ที่เก็บไว้ <span data-n></span></h2><div class="rf-row"><button type="button" class="btn-main" data-to="mockup">ใช้ทำ Mockup</button><button type="button" class="btn-line" data-to="storyboard">ใช้ทำ Storyboard</button></div></div><div data-board class="rf-wall"></div></section>
    <section data-found-wrap hidden><h2 class="panel-title rf-head">ผลการค้นหา</h2><div data-found class="rf-wall"></div></section>`;
  const $ = (q) => box.querySelector(q);
  const say = (t) => { $('[data-say]').textContent = t; };
  let found = [];

  const drawExt = () => {
    const q = $('[data-q]').value.split(',')[0].trim() || $('[data-topic]').value.trim().slice(0, 80) || 'poster design';
    $('[data-ext]').innerHTML = [['Pinterest', 'https://www.pinterest.com/search/pins/?q='], ['Behance', 'https://www.behance.net/search/projects?search='], ['Google Images', 'https://www.google.com/search?tbm=isch&q='], ['Meta Ad Library', 'https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=TH&q='], ['TikTok', 'https://www.tiktok.com/search?q=']]
      .map(([n, u]) => `<a href="${u}${encodeURIComponent(q)}" target="_blank" rel="noopener">${n}</a>`).join('');
  };
  function draw() {
    const used = board.filter((x) => x.on).length;
    $('[data-n]').textContent = board.length ? `${board.length} ภาพ ใช้อยู่ ${used}` : '';
    $('[data-board]').innerHTML = board.length ? board.map((p) => `<figure class="${p.on ? 'on' : ''}"><button type="button" class="rf-pic" data-use="${p.id}" aria-pressed="${p.on}"><img src="${p.data}" alt="${esc(p.by || 'ภาพอ้างอิง')}"><span>${p.on ? 'ใช้อยู่' : 'กดเพื่อใช้'}</span></button><figcaption>${p.why ? `<span>${esc(p.why)}</span>` : ''}<span class="rf-row">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">ที่มา</a>` : ''}<button type="button" class="link-btn" data-drop="${p.id}">ลบ</button></span></figcaption></figure>`).join('') : '<p class="panel-note">ยังไม่มีภาพ เริ่มจากให้ AI หาให้ หรือวางภาพที่คัดลอกมา</p>';
    $('[data-found-wrap]').hidden = !found.length;
    $('[data-found]').innerHTML = found.map((p, i) => { const kept = board.some((b) => b.src && b.src === p.src); return `<figure class="${kept ? 'on' : ''}"><button type="button" class="rf-pic" data-keep="${i}" ${kept ? 'disabled' : ''}><img src="${esc(p.src)}" alt="${esc(p.by)}" loading="lazy" referrerpolicy="no-referrer"><span>${kept ? 'เก็บแล้ว' : 'กดเพื่อเก็บ'}</span></button><figcaption><a href="${esc(/^https?:/.test(p.url) ? p.url : '#')}" target="_blank" rel="noopener">${esc(p.by)}</a></figcaption></figure>`; }).join('');
    drawExt();
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    const go = (job) => job.catch((err) => say(err.message || 'บันทึกภาพไม่ได้'));
    if (d.use) go(toggle(d.use));
    else if (d.drop) go(drop(d.drop));
    else if (d.keep) { b.disabled = true; go(keep(found[d.keep])); }
    else if (d.to) window.goTo(d.to);
  });
  const busy = async (btn, job) => { btn.disabled = true; try { await job(); } catch (e) { say(e.message); } btn.disabled = false; };
  $('[data-topic]').oninput = $('[data-q]').oninput = drawExt;
  $('[data-manual]').onsubmit = (e) => {
    e.preventDefault();
    const words = $('[data-q]').value.split(',').map((w) => w.trim()).filter(Boolean);
    if (!words.length) return say('กรุณาพิมพ์คำค้น');
    busy(e.submitter, async () => { say('กำลังค้นภาพ'); const got = await search(words, 4); found = got.photos; draw(); say(`${found.length ? `พบ ${found.length} ภาพ กดภาพที่ชอบเพื่อเก็บ` : 'ไม่พบภาพ ลองเปลี่ยนคำค้น'} ${got.note}`); });
  };
  $('[data-auto-find]').onclick = (e) => {
    const topic = $('[data-topic]').value.trim();
    if (!topic) return say('บอกก่อนว่าจะทำงานอะไร');
    busy(e.target, async () => {
      say('กำลังวิเคราะห์งานและคิดคำค้น');
      const b = window.Brands.active();
      const d = await window.studioAI({ step: 'brief', brand: b.name, audience: b.audience, tone: b.tone, content: topic });
      $('[data-q]').value = d.search_words;
      say('กำลังค้นภาพ');
      const hits = await search(d.search_words.split(',').map((w) => w.trim()).filter(Boolean));
      found = hits.photos;
      draw();
      if (!found.length) return say(`ไม่พบภาพ ลองแก้คำค้นแล้วกดค้นหาอีกครั้ง ${hits.note}`);
      say(`พบ ${found.length} ภาพ AI กำลังดูและเลือก`);
      const got = await pick(found, { topic, insight: d.insight });
      for (const x of board.filter((y) => y.on)) await toggle(x.id); // ชุดใหม่มาแทนชุดที่ใช้อยู่ ของเดิมยังเก็บไว้
      for (const p of [...got.picks].reverse()) await keep(p);
      draw();
      say(`AI เลือกให้ ${got.picks.length} ภาพและเก็บไว้แล้ว ถ้าไม่ชอบกดเลือกภาพอื่นด้านล่างได้ ${hits.note}`);
    });
  };
  const addFiles = async (files) => {
    let n = 0;
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      const u = URL.createObjectURL(f);
      try { await keep({ data: shrink(await decode(u)), by: f.name === 'image.png' ? 'วางจากคลิปบอร์ด' : f.name }); n++; } catch (e) { say(e.message); }
      URL.revokeObjectURL(u);
    }
    if (n) say(`เก็บเพิ่ม ${n} ภาพ`);
  };
  $('[data-up]').onchange = (e) => { addFiles([...e.target.files]); e.target.value = ''; };
  document.addEventListener('paste', (e) => { const files = [...(e.clipboardData?.files || [])]; if (files.length && !box.closest('.hidden')) { e.preventDefault(); addFiles(files); } });
  box.addEventListener('dragover', (e) => e.preventDefault());
  box.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]); else say('ลากจากเว็บนี้ไม่ได้ ให้คัดลอกรูปภาพแล้วกด Ctrl+V แทน'); });
  window.mountTool('refs', box, () => ready.then(draw));
})();
