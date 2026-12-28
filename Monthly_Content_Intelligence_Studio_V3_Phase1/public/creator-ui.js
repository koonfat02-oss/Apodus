// หน้าความรู้ตามหน้าที่ คลังตัวอย่างงานจริง และชิ้นส่วนที่ Mockup, Storyboard, ทำให้ทั้งไฟล์ ใช้ร่วมกัน
(() => {
  const K = window.Creator, lib = K.library();
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const web = (u) => /^https?:\/\//.test(u || '');
  const KIND = { image: 'ภาพเดี่ยว', carousel: 'คารูเซล', video: 'วิดีโอ', ad: 'โฆษณา', page: 'หน้าเว็บหรือระบบแบรนด์' };
  const TOPICS = { gold: 'ทองและเครื่องประดับ', finance: 'การเงิน', food: 'อาหารและเครื่องดื่ม', beauty: 'ความงาม', retail: 'สินค้าและค้าปลีก', service: 'บริการ', general: 'ใช้ได้ทุกธุรกิจ' };

  // ตัวอย่างที่เลือกเองใช้ก่อนที่ระบบเลือก เก็บแยกตามแบรนด์
  const PIN = window.brandKey('mcis_examples_v1'), MAX = 3;
  const pinned = () => { try { const x = JSON.parse(localStorage.getItem(PIN)); return Array.isArray(x) ? x.filter((id) => lib.refs.some((r) => r.id === id)) : []; } catch { return []; } };
  const pick = (text, o = {}) => K.examples(text, { ...o, pinned: pinned() });

  const works = (list) => (list?.length ? `<details><summary>แนวจากงานจริง ${list.length} ชิ้น</summary><ul class="ap-refs">${list.map((r) => `<li>${web(r.url) ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a>` : esc(r.title)} ${esc(r.take)}</li>`).join('')}</ul></details>` : '');
  const tags = (p) => { const t = [p?.pillar && `เสา${p.pillar}`, p?.stage && `ช่วง${p.stage}`, p?.hook_type && `hook แบบ${p.hook_type}`, p?.story && `โครงเรื่อง ${p.story}`].filter(Boolean); return t.length ? `<p class="ck-tags">${t.map((x) => `<span class="ap-tag">${esc(x)}</span>`).join('')}</p>` : ''; };
  const faqText = (faq) => (faq || []).filter((x) => x.q).map((x) => `ถาม: ${x.q}\nตอบ: ${x.a}`).join('\n\n');
  const block = (title, text) => (text ? `<details><summary>${title}</summary><p class="ck-text">${esc(text)}</p><button type="button" class="link-btn" data-ck-copy>คัดลอก</button></details>` : '');
  const checks = (found) => (found.length ? `<div class="ck-warn"><b>ดูก่อนโพสต์ ${found.length} จุด</b><ul>${found.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '<p class="ck-ok">ตรวจตัวเลขและคำอ้างแล้ว ไม่พบจุดที่ต้องแก้ ควรอ่านคำสะกดเองอีกครั้ง</p>');

  // ตรวจผลหนึ่งงาน รับรูปแบบเดียวกับที่โหมดอัตโนมัติเก็บ
  function review(out, source = '') {
    if (out.kind === 'video') return K.check({ source, copy: [out.caption, faqText(out.plan?.faq), ...out.scenes.flatMap((s) => [s.script, s.text])].join('\n') });
    return K.check({
      source, aiPhoto: out.variations.some((v) => v.photo && 'ai' in v), labelled: out.variations.every((v) => !v.photo || v.ai !== false),
      copy: [out.brief?.caption, faqText(out.brief?.faq), ...out.variations.flatMap((v) => [v.copy.head, v.copy.sub, v.copy.points, v.copy.number, v.copy.cta])].join('\n')
    });
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-ck-copy]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.previousElementSibling.textContent); b.textContent = 'คัดลอกแล้ว'; } catch { b.textContent = 'คัดลอกไม่ได้ ให้เลือกข้อความเอง'; }
  });
  window.CreatorKit = { pick, works, tags, faqText, block, checks, review };

  // ---------- หน้าความรู้
  const page = document.createElement('div');
  page.className = 'kn';
  page.innerHTML = `<div class="kn-roles" role="group" aria-label="หน้าที่">${Object.entries(K.ROLES).map(([id, r]) => `<button type="button" data-role="${id}">${r.name}</button>`).join('')}</div><div data-body></div>`;
  let role = 'strategist';
  const TABLES = {
    strategist: ['สัดส่วนเสาคอนเทนต์สำหรับเริ่มต้น', Object.entries(K.PILLARS).map(([k, v]) => [k, `${v}%`])],
    creative: ['แบบ hook 12 แบบ', Object.entries(K.HOOKS)],
    copywriter: ['โครงเรื่อง', Object.entries(K.STORIES)],
    video: ['จังหวะของคลิป 30 วินาที', K.beats(30).split(', ').map((x) => { const i = x.indexOf(' '); return [`${x.slice(0, i)} วินาที`, x.slice(i + 1)]; })]
  };
  const pageName = (p) => document.querySelector(`[data-page="${p}"]`)?.textContent.trim() || p;
  function draw() {
    const r = K.ROLES[role], units = lib.units.filter((u) => u.role === role), refs = lib.refs.filter((x) => x.roles?.includes(role)), t = TABLES[role];
    page.querySelectorAll('[data-role]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.role === role)));
    page.querySelector('[data-body]').innerHTML = `
      <div class="card p-5 kn-head"><h2>${r.name}</h2><p>${r.does}</p><h3>เว็บนำไปใช้ตรงไหน</h3><ul>${r.at.map(([p, x]) => `<li><a href="#${p}">${esc(pageName(p))}</a> ${x}</li>`).join('')}</ul></div>
      ${t ? `<section><h3 class="panel-title">${t[0]}</h3><table class="kn-table"><tbody>${t[1].map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table></section>` : ''}
      ${units.length ? `<section><h3 class="panel-title">หัวข้อย่อย ${units.length} เรื่อง</h3>${units.map((u) => `<details class="kn-unit"><summary>${esc(u.topic)}${u.recheck ? ' <span>ควรเช็กก่อนใช้</span>' : ''}</summary><ul>${u.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>${web(u.source) ? `<a href="${esc(u.source)}" target="_blank" rel="noopener">ที่มา</a>` : ''}</details>`).join('')}</section>` : ''}
      ${refs.length ? `<p class="kn-more"><a href="#refs" data-see="${role}">ดูตัวอย่างงานจริงของหน้าที่นี้ ${refs.length} ชิ้น</a></p>` : ''}`;
  }
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-role]'), see = e.target.closest('[data-see]');
    if (b) { role = b.dataset.role; draw(); }
    if (see) { Object.assign(filter, { role: see.dataset.see, kind: '', topic: '' }); drawShelf(); setTimeout(() => shelf.scrollIntoView(), 50); }
  });
  window.mountTool('knowledge', page, draw);

  // ---------- ตัวอย่างงานจริงในหน้าคลังภาพอ้างอิง
  const shelf = document.createElement('section');
  const filter = { role: '', kind: '', topic: '' };
  let open = false;
  const select = (k, label, opts) => { const has = Object.entries(opts).filter(([v]) => lib.refs.some((r) => (k === 'role' ? r.roles?.includes(v) : r[k] === v))); return `<label class="tool-label">${label}<select class="field" data-by="${k}"><option value="">ทั้งหมด</option>${has.map(([v, n]) => `<option value="${v}" ${filter[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`; };
  function drawShelf() {
    if (!lib.refs.length) return;
    const on = pinned(), list = lib.refs.filter((r) => (!filter.role || r.roles?.includes(filter.role)) && (!filter.kind || r.kind === filter.kind) && (!filter.topic || r.topic === filter.topic)).sort((a, b) => on.includes(b.id) - on.includes(a.id));
    const shown = open ? list : list.slice(0, 12);
    shelf.innerHTML = `<div class="rf-head"><h2 class="panel-title">ตัวอย่างงานจริงที่คัดไว้ <span>${lib.refs.length} ชิ้น</span></h2></div>
      <p class="panel-note">ระบบเลือกงานที่ใกล้โจทย์ให้เองทุกครั้งโดยไม่ใช้โควตาค้นภาพ ถ้าอยากกำหนดเอง กดใช้แนวนี้ได้ไม่เกิน ${MAX} ชิ้น AI หยิบเฉพาะโครงและอารมณ์ ไม่ลอกงาน บางชิ้นเป็นผลงานพอร์ตของนักออกแบบ ไม่ใช่แคมเปญทางการของแบรนด์</p>
      <div class="mk-opts ex-by">${select('topic', 'ธุรกิจ', TOPICS)}${select('kind', 'รูปแบบ', KIND)}${select('role', 'หน้าที่', Object.fromEntries(Object.entries(K.ROLES).map(([k, r]) => [k, r.name])))}</div>
      <p role="status" class="panel-note" data-ex-say>${on.length ? `ใช้แนวที่เลือกเอง ${on.length} ชิ้นกับทุกงานของแบรนด์นี้` : ''}</p>
      <ul class="ex-list">${shown.map((r) => `<li class="${on.includes(r.id) ? 'on' : ''}"><a class="ex-pic" href="${web(r.url) ? esc(r.url) : '#refs'}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${web(r.image) ? `<img src="${esc(r.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</a><div><a href="${web(r.url) ? esc(r.url) : '#refs'}" target="_blank" rel="noopener">${esc(r.title)}</a><span>${esc([r.by, KIND[r.kind], r.industry].filter(Boolean).join(', '))}</span></div><p>${esc(r.take)}</p><button type="button" class="btn-line" data-pin="${esc(r.id)}" aria-pressed="${on.includes(r.id)}">${on.includes(r.id) ? 'เลิกใช้' : 'ใช้แนวนี้'}</button></li>`).join('') || '<li><p>ไม่มีตัวอย่างตรงตัวกรองนี้</p></li>'}</ul>
      ${list.length > shown.length ? `<button type="button" class="btn-line" data-all>ดูอีก ${list.length - shown.length} ชิ้น</button>` : ''}`;
  }
  shelf.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.remove(); }, true); // เจ้าของลบภาพแล้ว ยังเหลือลิงก์และคำอธิบาย
  shelf.addEventListener('change', (e) => { const k = e.target.dataset.by; if (k) { filter[k] = e.target.value; drawShelf(); shelf.querySelector(`[data-by="${k}"]`).focus(); } });
  shelf.addEventListener('click', (e) => {
    if (e.target.closest('[data-all]')) { open = true; return drawShelf(); }
    const b = e.target.closest('[data-pin]');
    if (!b) return;
    const now = pinned(), id = b.dataset.pin, has = now.includes(id), tell = (t) => { shelf.querySelector('[data-ex-say]').textContent = t; };
    if (!has && now.length >= MAX) return tell(`เลือกได้ไม่เกิน ${MAX} ชิ้น เลิกใช้ชิ้นอื่นก่อน`);
    try { localStorage.setItem(PIN, JSON.stringify(has ? now.filter((x) => x !== id) : [...now, id])); } catch { return tell('บันทึกไม่ได้ เพราะพื้นที่เก็บในเบราว์เซอร์เต็ม'); }
    drawShelf();
    shelf.querySelector(`[data-pin="${CSS.escape(id)}"]`)?.focus();
  });
  window.mountTool('refs', shelf);
  drawShelf();
})();
