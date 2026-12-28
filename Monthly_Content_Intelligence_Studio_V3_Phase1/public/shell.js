// โครงของเว็บ: เมนู การเปลี่ยนหน้า แถบเดือน และหน้าเริ่มงาน
(() => {
  const el = (id) => document.getElementById(id);
  const MONTHS_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  // month: แสดงแถบเดือน เพราะตัวเลขในหน้านั้นเปลี่ยนตามเดือนที่เลือก
  const PAGES = {
    home: { note: 'งานของเดือนนี้ เรียงตามลำดับที่ต้องทำ', month: true },
    brands: { note: 'ข้อมูล โลโก้ และสีของแบรนด์ที่กำลังทำงาน' },
    connect: { note: 'ดึงโพสต์จาก Facebook หรือเปิดไฟล์ที่สำรองไว้' },
    select: { note: 'เฉพาะโพสต์ที่เลือกจะถูกนับในรายงานของเดือน', month: true },
    dashboard: { note: 'ตัวเลขหลักและไฮไลต์จากโพสต์ที่เลือก', month: true },
    ranking: { note: 'โพสต์ที่ทำได้ดีที่สุด และความเปลี่ยนแปลงจากเดือนที่เทียบ', month: true },
    platform: { note: 'สัดส่วนยอดวิวของแต่ละช่องทาง', month: true },
    yearly: { note: 'แนวโน้มทั้งปีจากทุกโพสต์ ไม่ขึ้นกับการเลือกโพสต์' },
    auto: { note: 'ใส่ไฟล์แผนครั้งเดียว ระบบวิเคราะห์ หา ref ออกแบบ และเขียนบทให้ทุกงาน' },
    calendar: { note: 'งานทั้งหมดของแบรนด์นี้ พร้อมสถานะตั้งแต่วางแผนจนโพสต์' },
    refs: { note: 'หาภาพอ้างอิงจากอินเทอร์เน็ต เก็บแยกตามแบรนด์ แล้วส่งต่อให้ Mockup กับ Storyboard' },
    knowledge: { note: 'หลักการทำงานของแต่ละหน้าที่ และจุดที่เว็บนี้นำไปใช้ตอนคิด เขียน ออกแบบ และตรวจงาน' },
    storyboard: { note: 'พิมพ์เรื่องที่อยากทำ แล้วให้ AI คิดไอเดีย เขียนบท และสร้างภาพทุกฉาก' },
    mockup: { note: 'วางเนื้อหาโพสต์ แล้วให้ AI วิเคราะห์ หา ref และออกแบบให้หลายแนว' },
    client: { note: 'ตรวจตัวเลข เขียนบทวิเคราะห์ แล้วสร้างไฟล์ส่งลูกค้า' },
    export: { note: 'สไลด์สรุปและข้อมูลสำหรับ Canva ของเดือนที่เลือก', month: true },
    backup: { note: 'ข้อมูลเก็บอยู่ในเบราว์เซอร์เครื่องนี้ ดาวน์โหลดไฟล์เก็บไว้เสมอ' }
  };
  const onShow = {};
  let current = 'home';
  let railYear = null;

  const links = [...document.querySelectorAll('[data-page]')];
  const nav = el('appNav'), scrim = el('navScrim'), menuBtn = el('toggleSidebarBtn');
  const small = window.matchMedia('(max-width: 1023px)');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    nav.inert = small.matches && !open;
    scrim.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) nav.querySelector('[aria-current]')?.focus();
  }
  menuBtn.onclick = () => setMenu(true);
  scrim.onclick = () => setMenu(false);
  small.addEventListener('change', () => setMenu(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  function show(name) {
    if (!PAGES[name]) return;
    current = name;
    state.activeTab = name;
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('hidden', p.id !== `tab-${name}`));
    links.forEach((a) => { if (a.dataset.page === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    el('pageTitle').textContent = links.find((a) => a.dataset.page === name).textContent.trim();
    el('pageNote').textContent = PAGES[name].note;
    el('monthBar').hidden = !PAGES[name].month;
    if (name === 'home') renderHome(computeSummary());
    if (name === 'yearly') renderYearlyTab();
    else if (PAGES[name].month || name === 'client') renderMonthlyTabs();
    if (name === 'calendar') window.renderCalendar();
    onShow[name]?.();
    window.scrollTo(0, 0);
  }

  window.goTo = (name) => {
    if (location.hash.slice(1) === name) show(name);
    else location.hash = name; // hashchange จะเรียก show ให้ ปุ่มย้อนกลับจึงใช้ได้
  };
  // hash อื่น เช่นลิงก์ยืนยันอีเมลของ Supabase จะถูกปล่อยผ่าน
  window.addEventListener('hashchange', () => { setMenu(false); show(location.hash.slice(1) || 'home'); });
  links.forEach((a) => a.addEventListener('click', () => { if (a.dataset.page === current) setMenu(false); }));

  // เครื่องมือสร้างคอนเทนต์วางตัวเองลงในหน้าของมัน
  window.mountTool = (name, box, shown) => {
    el(`tab-${name}`).append(box);
    if (shown) onShow[name] = shown;
  };

  const monthName = (m) => (m === 'ALL' ? 'ทุกเดือน' : `${MONTHS_FULL[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`);

  function pickMonth(m) {
    el('monthSelect').value = m;
    el('monthSelect').dispatchEvent(new Event('change'));
  }

  function renderRail() {
    const years = [...new Set(state.posts.map(yearOf).filter(Boolean))].sort();
    if (!years.includes(railYear)) railYear = state.activeMonth === 'ALL' ? years.at(-1) : Number(state.activeMonth.slice(0, 4));
    if (!years.includes(railYear)) railYear = years.at(-1);
    el('railYear').textContent = railYear || '';
    el('railPrev').disabled = railYear === years[0] || !years.length;
    el('railNext').disabled = railYear === years.at(-1);
    const rows = MONTHS_FULL.map((full, i) => {
      const m = `${railYear}-${String(i + 1).padStart(2, '0')}`;
      const posts = getMonthPosts(m);
      return { m, full, short: THAI_MONTHS[i], n: posts.length, views: sumPosts(posts).views };
    });
    const max = Math.max(1, ...rows.map((r) => r.views));
    const focused = document.activeElement?.dataset?.month;
    el('monthRail').innerHTML = rows.map((r) => {
      const compare = state.activeMonth !== 'ALL' && r.m === state.compareMonth;
      const label = r.n ? `${r.full} ${railYear} ${r.n} โพสต์ ${fmtNum(r.views)} วิว${compare ? ' เดือนที่ใช้เทียบ' : ''}` : `${r.full} ${railYear} ไม่มีข้อมูล`;
      return `<button type="button" data-month="${r.m}" class="${compare ? 'compare' : ''}" aria-pressed="${r.m === state.activeMonth}" aria-label="${label}" title="${label}" ${r.n ? '' : 'disabled'}><span class="bar"><i style="height:${r.n ? Math.max(6, Math.round((r.views / max) * 100)) : 0}%"></i></span>${r.short}</button>`;
    }).join('');
    el('monthRail').querySelectorAll('button').forEach((b) => { b.onclick = () => pickMonth(b.dataset.month); });
    if (focused) el('monthRail').querySelector(`[data-month="${focused}"]`)?.focus();
    el('railAll').setAttribute('aria-pressed', String(state.activeMonth === 'ALL'));
  }
  const stepYear = (d) => () => { railYear += d; renderRail(); };
  el('railPrev').onclick = stepYear(-1);
  el('railNext').onclick = stepYear(1);
  el('railAll').onclick = () => pickMonth('ALL');

  function renderHome(s) {
    const months = getMonths().length;
    const pool = getMonthPosts(state.activeMonth).length;
    const texts = loadClientStore().texts?.[state.clientMonth] || {};
    const written = TX_KEYS.filter((k) => (texts[k] || '').trim()).length;
    const name = monthName(state.activeMonth);
    const change = s.metrics.views.trend === 'flat' ? '' : ` ${s.metrics.views.text} จาก${monthName(state.compareMonth)}`;
    const d = new Date();
    const plan = window.Calendar.counts(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    const steps = [
      ['นำข้อมูลเข้า', state.demoMode ? 'ตอนนี้เป็นข้อมูลตัวอย่าง เชื่อมเพจหรือเปิดไฟล์สำรองเพื่อใช้ข้อมูลจริง' : `มี ${fmtNum(state.posts.length)} โพสต์ จาก ${months} เดือน`, [['connect', 'นำข้อมูลเข้า']]],
      [`ดูผลของ${name}`, `เลือกไว้ ${s.curr.posts} จาก ${pool} โพสต์ ยอดวิวรวม ${fmtNum(s.curr.views)}${change}`, [['dashboard', 'ดูสรุปเดือน'], ['select', 'เลือกโพสต์']]],
      ['สร้างคอนเทนต์ชุดถัดไป', plan.total ? `ปฏิทินเดือน${MONTHS_FULL[d.getMonth()]}มี ${plan.total} งาน รอตรวจ ${plan.review} งาน` : 'ใส่ไฟล์แผนครั้งเดียว ระบบทำภาพและบทให้ทุกงาน', [['auto', 'ใส่ไฟล์แผน'], ['calendar', 'เปิดปฏิทิน']]],
      ['ส่งรายงานลูกค้า', `บทวิเคราะห์${state.clientMonth ? `ของ${monthName(state.clientMonth)} ` : ''}เขียนแล้ว ${written} จาก ${TX_KEYS.length} หัวข้อ`, [['client', 'เปิดรายงานลูกค้า'], ['export', 'ทำสไลด์']]]
    ];
    el('homeSteps').innerHTML = steps.map(([title, text, actions]) => `<li><div><h2>${esc(title)}</h2><p>${esc(text)}</p></div><div class="step-actions">${actions.map(([page, label], i) => `<a href="#${page}" class="${i ? 'btn-line' : 'btn-main'}">${label}</a>`).join('')}</div></li>`).join('');
  }

  // index.html เรียกทุกครั้งที่ตัวเลขของเดือนเปลี่ยน
  let lastMonth;
  window.renderShell = (s) => {
    if (state.activeMonth !== lastMonth) { lastMonth = state.activeMonth; if (lastMonth !== 'ALL') railYear = Number(lastMonth.slice(0, 4)); }
    renderRail();
    renderHome(s);
  };

  // แท็บที่เปิดค้างไว้จะยังใช้โค้ดเก่าหลังอัปเดตเว็บ ตรวจเมื่อกลับมาที่แท็บ แล้วบอกให้โหลดใหม่
  const files = ['/', '/app.css', ...[...document.scripts].map((x) => x.src).filter((x) => x.startsWith(location.origin))];
  const version = async () => (await Promise.all(files.map((x) => fetch(x, { method: 'HEAD', cache: 'no-store' }).then((r) => (r.ok ? r.headers.get('etag') || '' : Promise.reject(new Error())))))).join('|');
  const loaded = version().catch(() => '');
  let checkedAt = Date.now();
  async function checkVersion() {
    if (document.hidden || Date.now() - checkedAt < 60000 || el('newVersion')) return;
    checkedAt = Date.now();
    const [was, now] = [await loaded, await version().catch(() => '')];
    if (!was || !now || was === now || el('newVersion')) return;
    const bar = document.createElement('div');
    bar.id = 'newVersion'; bar.className = 'new-version'; bar.setAttribute('role', 'status');
    bar.innerHTML = '<span>เว็บมีเวอร์ชันใหม่ หน้านี้ยังเป็นเวอร์ชันเก่า ดาวน์โหลดงานที่ค้างไว้ก่อนโหลดใหม่</span><button type="button" class="btn-main">โหลดเวอร์ชันใหม่</button>';
    bar.querySelector('button').onclick = () => location.reload();
    document.body.append(bar);
  }
  document.addEventListener('visibilitychange', checkVersion);
  window.addEventListener('focus', checkVersion);
  window.addEventListener('hashchange', checkVersion);

  if (window.Chart) { Chart.defaults.font.family = 'Anuphan, sans-serif'; Chart.defaults.font.size = 13; Chart.defaults.color = '#5A657D'; Chart.defaults.borderColor = '#EDF0F5'; }
  setMenu(false);
  // รอให้ index.html วาดข้อมูลชุดแรกก่อน แล้วจึงเปิดหน้าตามลิงก์
  window.addEventListener('DOMContentLoaded', () => show(PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'home'));
})();
