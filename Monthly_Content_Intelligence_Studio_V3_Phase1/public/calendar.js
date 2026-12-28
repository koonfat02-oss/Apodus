// ปฏิทินคอนเทนต์: รับงานจากไฟล์แผน บท และ Mockup แล้วตามสถานะจนโพสต์
// ค่าสถานะตรงกับตาราง content_calendar ใน Supabase
(() => {
  const KEY = 'mcis_calendar_v1';
  const STATUS = { planned: 'วางแผน', in_progress: 'กำลังทำ', review: 'รอตรวจ', approved: 'อนุมัติแล้ว', published: 'โพสต์แล้ว', cancelled: 'ยกเลิก' };
  const PLATFORMS = ['Facebook', 'Instagram', 'TikTok', 'YouTube', 'อื่น ๆ'];
  const FORMATS = ['Static', 'Album', 'Reel', 'Video', 'Story'];
  const DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const SHORT = [/^(jan|ม\.?ค|มกรา)/i, /^(feb|ก\.?พ|กุมภา)/i, /^(mar|มี\.?ค|มีนา)/i, /^(apr|เม\.?ย|เมษา)/i, /^(may|พ\.?ค|พฤษภา)/i, /^(jun|มิ\.?ย|มิถุนา)/i, /^(jul|ก\.?ค|กรกฎา)/i, /^(aug|ส\.?ค|สิงหา)/i, /^(sep|ก\.?ย|กันยา)/i, /^(oct|ต\.?ค|ตุลา)/i, /^(nov|พ\.?ย|พฤศจิกา)/i, /^(dec|ธ\.?ค|ธันวา)/i];
  const el = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const today = () => { const d = new Date(); return ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const isImage = (f) => /static|album|image|photo|poster|carousel|single|story|ภาพ|อัลบั้ม/i.test(f || '');

  const load = () => { try { const x = JSON.parse(localStorage.getItem(window.brandKey(KEY)) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
  let items = load();
  let view = today().slice(0, 7);
  let filter = '';
  window.addEventListener('storage', (e) => { if (e.key === window.brandKey(KEY)) { items = load(); if (!el('tab-calendar').classList.contains('hidden')) render(); } });
  const save = () => {
    try { localStorage.setItem(window.brandKey(KEY), JSON.stringify(items)); return true; } catch { showToast('บันทึกปฏิทินไม่ได้ เพราะพื้นที่เก็บในเบราว์เซอร์เต็ม', 'error'); return false; }
  };

  // รับวันที่จากไฟล์แผน เช่น 22 JAN, 22 ม.ค. 2570, 05.01.2570, 2027-01-22 ถ้าอ่านไม่ออกจะคืนค่าว่าง
  function parseDate(raw, hint = '') {
    const t = String(raw || '').trim();
    const year = (y) => { let n = Number(y); if (n < 100) n += n >= 60 ? 2500 : 2000; return n > 2400 ? n - 543 : n; };
    const make = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d ? ymd(y, m, d) : ''; };
    let m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return make(year(m[1]), Number(m[2]), Number(m[3]));
    m = t.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
    if (m) return make(year(m[3]), Number(m[2]), Number(m[1]));
    const a = t.match(/(\d{1,2})\s*([A-Za-z\u0E00-\u0E7F.]+)\s*(\d{4}|\d{2})?/);
    const b = t.match(/([A-Za-z]{3,})\.?\s+(\d{1,2})(?:,?\s*(\d{4}))?/);
    const pick = (word) => SHORT.findIndex((r) => r.test(word)) + 1;
    let d, mon, y;
    if (a && pick(a[2])) [d, mon, y] = [Number(a[1]), pick(a[2]), a[3]];
    else if (b && pick(b[1])) [d, mon, y] = [Number(b[2]), pick(b[1]), b[3]];
    if (!mon) return '';
    y = y || (String(hint).match(/(20\d{2}|25\d{2})/) || [])[1];
    if (y) return make(year(y), mon, d);
    // ไม่บอกปี: ใช้ปีที่ทำให้วันนั้นใกล้วันนี้ที่สุด
    const now = new Date();
    const best = [-1, 0, 1].map((k) => now.getFullYear() + k).sort((p, q) => Math.abs(new Date(p, mon - 1, d) - now) - Math.abs(new Date(q, mon - 1, d) - now))[0];
    return make(best, mon, d);
  }

  const clean = (v) => { const s = String(v ?? '').trim(); return s === '-' ? '' : s; };
  function add(c) {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(c.date || '') ? c.date : parseDate(c.date, `${c.project || ''} ${c.yearHint || ''}`);
    const title = clean(c.title);
    if (!title) return null;
    const same = items.find((x) => x.title.toLowerCase() === title.toLowerCase() && x.date === date && x.format === clean(c.format));
    if (same) return { item: same, added: false };
    const item = { id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, title, date, platform: c.platform || 'Facebook', format: clean(c.format), status: STATUS[c.status] ? c.status : 'planned', objective: clean(c.objective), need: clean(c.need), keywords: clean(c.keywords), project: clean(c.project), link: clean(c.link), notes: clean(c.notes) || (!date && clean(c.date) ? `วันที่ในแผน: ${clean(c.date)}` : '') };
    items.push(item);
    if (!save()) { items.pop(); return null; }
    return { item, added: true };
  }
  function update(id, patch) {
    const item = items.find((x) => x.id === id);
    if (!item) return null;
    const before = { ...item };
    Object.assign(item, patch);
    if (!save()) { Object.assign(item, before); return null; }
    return item;
  }

  window.Calendar = {
    add, update, parseDate,
    get: (id) => items.find((x) => x.id === id),
    all: () => items,
    addMany(list) {
      // รายการที่ไม่บอกปี ใช้ปีเดียวกับรายการอื่นในไฟล์
      const yearHint = (list.map((c) => `${c.project} ${c.date}`).join(' ').match(/(20\d{2}|25\d{2})/) || [])[1];
      const r = list.map((c) => add({ ...c, yearHint })).filter(Boolean);
      const fresh = r.filter((x) => x.added);
      const first = fresh.map((x) => x.item.date).filter(Boolean).sort()[0];
      if (first) view = first.slice(0, 7);
      return { added: fresh.length, skipped: r.length - fresh.length, undated: fresh.filter((x) => !x.item.date).length };
    },
    merge(list) { // จากไฟล์สำรอง: งานที่ id ตรงกันใช้ข้อมูลในไฟล์
      const before = items;
      const map = new Map(items.map((x) => [x.id, x]));
      list.forEach((x) => { if (x && typeof x.id === 'string' && x.title) map.set(x.id, { ...x, title: String(x.title), date: /^\d{4}-\d{2}-\d{2}$/.test(x.date) ? x.date : '', format: String(x.format || ''), status: STATUS[x.status] ? x.status : 'planned' }); });
      items = [...map.values()];
      if (!save()) items = before;
    },
    counts(month) {
      const list = items.filter((x) => x.date.startsWith(month) && x.status !== 'cancelled');
      return { total: list.length, review: list.filter((x) => x.status === 'review').length };
    }
  };

  // ---------- หน้าปฏิทิน
  const chip = (x) => `<button type="button" class="cal-item" data-id="${esc(x.id)}" data-status="${x.status}" draggable="true"><b>${esc(x.title)}</b><span>${STATUS[x.status]}${x.format ? ` ${esc(x.format)}` : ''}</span></button>`;

  function render() {
    const [y, m] = view.split('-').map(Number);
    el('calMonth').textContent = `${MONTHS[m - 1]} ${y}`;
    const inMonth = items.filter((x) => x.date.startsWith(view));
    const shown = (x) => !filter || x.status === filter;
    el('calFilters').innerHTML = [['', 'ทั้งหมด', inMonth.length], ...Object.entries(STATUS).map(([k, l]) => [k, l, inMonth.filter((x) => x.status === k).length])]
      .map(([k, l, n]) => `<button type="button" data-filter="${k}" data-status="${k}" aria-pressed="${filter === k}">${l} ${n}</button>`).join('');
    const lead = new Date(y, m - 1, 1).getDay();
    const days = new Date(y, m, 0).getDate();
    const now = today();
    let html = DAYS.map((d) => `<div class="cal-head">${d}</div>`).join('') + '<div class="cal-blank"></div>'.repeat(lead);
    for (let d = 1; d <= days; d++) {
      const date = ymd(y, m, d);
      const list = inMonth.filter((x) => x.date === date && shown(x));
      html += `<div class="cal-day${date === now ? ' today' : ''}${list.length ? '' : ' empty'}" data-date="${date}"><button type="button" class="cal-date" data-new="${date}" aria-label="เพิ่มงานวันที่ ${d} ${MONTHS[m - 1]}"><span>${d}</span><small>${DAYS[(lead + d - 1) % 7]}</small></button>${list.map(chip).join('')}</div>`;
    }
    html += '<div class="cal-blank"></div>'.repeat((7 - ((lead + days) % 7)) % 7);
    el('calGrid').innerHTML = html;
    const loose = items.filter((x) => !x.date && shown(x));
    el('calLoose').hidden = !loose.length;
    el('calLooseList').innerHTML = loose.map(chip).join('');
    el('calEmpty').hidden = Boolean(inMonth.length || loose.length);
  }

  let editing = null;
  function openItem(item, date = '') {
    editing = item || null;
    const f = el('calForm').elements;
    const x = item || { title: '', date, platform: 'Facebook', format: 'Static', status: 'planned', objective: '', need: '', link: '', notes: '' };
    f.format.innerHTML = [...new Set([...FORMATS, x.format].filter(Boolean))].map((v) => `<option>${esc(v)}</option>`).join('');
    f.platform.innerHTML = [...new Set([...PLATFORMS, x.platform].filter(Boolean))].map((v) => `<option>${esc(v)}</option>`).join('');
    ['title', 'date', 'platform', 'format', 'status', 'objective', 'need', 'link', 'notes'].forEach((k) => { f[k].value = x[k] || ''; });
    el('calDialogTitle').textContent = item ? 'แก้ไขงาน' : 'เพิ่มงาน';
    el('calDelete').hidden = el('calTools').hidden = !item;
    if (item) {
      const image = isImage(item.format);
      el('calTools').querySelectorAll('[data-tool]').forEach((b) => { b.hidden = (b.dataset.tool === 'storyboard') === image; });
    }
    el('calSay').textContent = '';
    el('calDialog').showModal();
  }

  function readForm() {
    const f = el('calForm').elements;
    const v = Object.fromEntries(['title', 'date', 'platform', 'format', 'status', 'objective', 'need', 'link', 'notes'].map((k) => [k, f[k].value.trim()]));
    if (!v.title) { el('calSay').textContent = 'กรุณาใส่หัวข้อ'; return null; }
    if (v.link && !/^https?:\/\//i.test(v.link)) { el('calSay').textContent = 'ลิงก์งานต้องขึ้นต้นด้วย https://'; return null; }
    return v;
  }
  function commit() {
    const v = readForm();
    if (!v) return null;
    if (editing) return update(editing.id, v);
    const r = add(v);
    if (r && !r.added) { el('calSay').textContent = 'มีงานหัวข้อนี้ในวันเดียวกันอยู่แล้ว'; return null; }
    return r?.item || null;
  }

  window.addEventListener('DOMContentLoaded', () => {
    const page = el('tab-calendar');
    el('calForm').elements.status.innerHTML = Object.entries(STATUS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
    const step = (d) => () => { const [y, m] = view.split('-').map(Number); const n = new Date(y, m - 1 + d, 1); view = ymd(n.getFullYear(), n.getMonth() + 1, 1).slice(0, 7); render(); };
    el('calPrev').onclick = step(-1);
    el('calNext').onclick = step(1);
    el('calToday').onclick = () => { view = today().slice(0, 7); render(); };
    el('calAdd').onclick = () => openItem(null, view === today().slice(0, 7) ? today() : `${view}-01`);
    page.addEventListener('click', (e) => {
      const it = e.target.closest('.cal-item'), day = e.target.closest('[data-new]'), fl = e.target.closest('[data-filter]');
      if (it) openItem(window.Calendar.get(it.dataset.id));
      else if (day) openItem(null, day.dataset.new);
      else if (fl) { filter = fl.dataset.filter; render(); el('calFilters').querySelector(`[data-filter="${filter}"]`).focus(); }
    });
    // ลากงานไปวันอื่นได้ ส่วนบนมือถือให้แก้วันที่ในหน้าต่างแก้ไข
    page.addEventListener('dragstart', (e) => { const it = e.target.closest?.('.cal-item'); if (it) e.dataTransfer.setData('text/plain', it.dataset.id); });
    page.addEventListener('dragover', (e) => { if (e.target.closest('.cal-day')) e.preventDefault(); });
    page.addEventListener('drop', (e) => {
      const day = e.target.closest('.cal-day');
      if (!day) return;
      e.preventDefault();
      if (update(e.dataTransfer.getData('text/plain'), { date: day.dataset.date })) render();
    });
    el('calForm').onsubmit = (e) => {
      e.preventDefault();
      const item = commit();
      if (!item) return;
      if (item.date) view = item.date.slice(0, 7);
      el('calDialog').close();
      render();
      showToast('บันทึกงานแล้ว', 'success');
    };
    el('calClose').onclick = () => el('calDialog').close();
    el('calDelete').onclick = () => {
      if (!window.confirm(`ลบ “${editing.title}” ออกจากปฏิทิน`)) return;
      const before = items;
      items = items.filter((x) => x !== editing);
      if (!save()) { items = before; return; }
      el('calDialog').close(); render();
      showToast('ลบงานแล้ว', 'success');
    };
    el('calTools').onclick = (e) => {
      const tool = e.target.closest('[data-tool]')?.dataset.tool;
      if (!tool) return;
      const item = commit();
      if (!item) return;
      if (item.status === 'planned') update(item.id, { status: 'in_progress' });
      el('calDialog').close();
      const c = { ...item, brand: window.Brands.active().name, calId: item.id };
      if (tool === 'mockup') window.openMockup(c);
      else if (tool === 'template') window.autoTemplate(c);
      else window.openStoryboard(c);
    };
  });
  window.renderCalendar = render;
})();
