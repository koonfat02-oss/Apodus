// Mockup: วางเนื้อหา แล้วให้ AI วิเคราะห์ หาภาพอ้างอิง และออกแบบหลายแนวในครั้งเดียว
// AI สร้างเฉพาะภาพ ส่วนข้อความไทยวางด้วย compose.js จึงสะกดตรงและแก้ได้ทุกชิ้น
// สร้างได้หลายชุด: ชุดหนึ่งอยู่บนหน้า Mockup อีกชุดทำงานเบื้องหลังให้โหมดอัตโนมัติ (autopilot.js)
window.createMockup = (onPage) => {
  const C = window.Compose;
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const HISTORY_KEY = 'studio_mockup_recent_styles_v1';
  const TOKEN_KEY = 'studio_mockup_token_usage_v1';
  const CANVA_KEY = 'mcis_canva_links_v1';
  const readJson = (k, or) => { try { return JSON.parse(localStorage.getItem(k)) || or; } catch { return or; } };
  const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* พื้นที่เต็ม ไม่กระทบงานที่ทำอยู่ */ } };
  const cleanBrandName = (raw) => String(raw || '').replace(/\.(pptx|pdf|csv|txt|md)$/i, '').replace(/\s*-\s*communication.*$/i, '').replace(/\([^)]*\)/g, '').replace(/\b20\d{2}\b/g, '').replace(/\s+/g, ' ').trim();
  const LOOKS = ['ภาพถ่ายไลฟ์สไตล์', 'ภาพสินค้าในสตูดิโอ', 'ภาพฟิล์มย้อนยุค', 'มินิมอล', 'หรูหรา', 'สีสดจัดจ้าน', '3D น่ารัก', 'ภาพวาดประกอบ', 'งานตัดกระดาษ', 'คอลลาจ', 'โลกจิ๋ว', 'เหนือจริง', 'ไทยร่วมสมัย', 'โปสเตอร์ญี่ปุ่น', 'ล้ำอนาคต'];

  const input = (n, label, ph = '') => `<label class="tool-label">${label}<input class="field" data-f="${n}" placeholder="${ph}"></label>`;
  const area = (n, label, rows, ph = '') => `<label class="tool-label">${label}<textarea class="field" data-f="${n}" rows="${rows}" placeholder="${ph}"></textarea></label>`;
  const box = document.createElement('div');
  box.innerHTML = `
    <div class="card p-5 mk-auto">
      <label class="tool-label">เนื้อหาโพสต์หรือโจทย์<textarea class="field" data-f="content" rows="4" placeholder="วางแคปชัน บรีฟ หรือพิมพ์สั้น ๆ ว่าอยากได้ภาพอะไร"></textarea></label>
      <div class="mk-opts">
        <label class="tool-label">ขนาด<select class="field" data-f="ratio"><option value="4:5">ฟีดแนวตั้ง 4:5</option><option value="1:1">จัตุรัส 1:1</option><option value="9:16">สตอรี่ 9:16</option><option value="16:9">แนวนอน 16:9</option></select></label>
        <label class="tool-label">จำนวนแบบ<select class="field" data-f="varCount"><option>1</option><option>2</option><option selected>3</option><option>4</option><option>6</option></select></label>
        <label class="tool-label">แนวภาพ<input class="field" data-f="concept" list="mkLooks" placeholder="เว้นว่างให้ AI เลือกหลายแนว"><datalist id="mkLooks">${LOOKS.map((l) => `<option value="${l}">`).join('')}</datalist></label>
      </div>
      <div class="mk-checks"><label><input type="checkbox" data-review checked> ให้ AI ตรวจและแก้ภาพก่อนส่ง</label><label><input type="checkbox" data-web-refs checked> หา ref จากอินเทอร์เน็ตก่อนออกแบบ</label><label><input type="checkbox" data-lock> ใช้สีและฟอนต์ของแบรนด์ทุกแบบ</label><label><input type="checkbox" data-ai-label checked> ใส่ป้าย "${window.Creator.LABEL}" บนภาพ</label></div>
      <details data-more><summary>กำหนดข้อความและรูปเอง</summary>
        <p class="panel-note">ช่องที่เว้นว่าง AI จะเติมให้จากเนื้อหา ช่องที่คุณพิมพ์ AI จะใช้ตามนั้น</p>
        <div class="sb-grid">
          ${input('product', 'ชื่องาน', 'เช่น โปรต้นปี')}${input('headline', 'พาดหัวบนภาพ')}
          ${input('sub', 'คำโปรย')}${input('price', 'ตัวเลขหรือราคาเด่น', 'เช่น 0.8% หรือ 59.-')}
          ${area('benefits', 'จุดเด่น บรรทัดละข้อ', 3)}${area('need', 'รายละเอียดเพิ่มเติม', 3)}
          ${input('cta', 'ข้อความปุ่ม')}${input('displayBrand', 'ชื่อแบรนด์บนภาพ')}
          ${input('customer', 'กลุ่มลูกค้า')}${input('goal', 'เป้าหมาย')}
          ${input('extra', 'อยากให้มีอะไรในภาพ', 'เช่น มือคนถือแก้ว แสงเช้า')}${input('campaignInternal', 'ชื่อแคมเปญภายใน ไม่ขึ้นบนภาพ')}
        </div>
        <div class="sb-grid mk-files">
          <label class="tool-label">โลโก้<input type="file" accept="image/png,image/jpeg" data-file="logo"></label>
          <label class="tool-label">รูปสินค้าจริง<input type="file" accept="image/png,image/jpeg" data-file="product" multiple></label>
          <label class="tool-label">ภาพพื้นหลังของคุณ<input type="file" accept="image/png,image/jpeg" data-file="bg"></label>
          <label class="tool-label">วิธีใส่สินค้า<select class="field" data-f="productMode"><option value="auto">เลือกให้ตามไฟล์</option><option value="cut">วางรูปจริงทับภาพ</option><option value="scene">ให้ AI จัดฉากให้ รูปสินค้าอาจเพี้ยนเล็กน้อย</option></select></label>
        </div>
        <div class="step-actions"><button type="button" class="link-btn" data-load-kit>ใช้ค่าของแบรนด์</button><button type="button" class="link-btn" data-save-kit>บันทึกโลโก้และสีเข้าแบรนด์</button><button type="button" class="link-btn" data-audit-mk>ตรวจคำผิดและให้คะแนน</button></div>
      </details>
      <div class="rf-row"><button type="button" class="btn-main" data-make>วิเคราะห์แล้วออกแบบให้</button><span class="panel-note" data-usage></span></div>
    </div>
    <p role="status" data-status class="rf-say"></p>
    <div data-audit-mk-out hidden></div>
    <section data-brief hidden class="mk-brief"><div><h2 class="panel-title">สิ่งที่ AI อ่านได้จากเนื้อหา</h2><p data-insight></p><div data-plan class="ck-kit"></div></div><div><h2 class="panel-title">ref ที่ใช้</h2><div data-used class="mk-used"></div></div></section>
    <div data-theme class="ap-themes"></div>
    <div data-grid class="mk-grid"></div>
    <section data-editor hidden class="card p-5 mk-edit">
      <div class="mk-stage"><canvas data-canvas aria-label="ภาพที่กำลังแก้"></canvas><p class="panel-note">ลากข้อความหรือรูปเพื่อย้ายตำแหน่ง <button type="button" class="link-btn" data-reset-pos hidden>คืนตำแหน่งเดิม</button></p><p class="panel-note" data-missing></p><div data-check></div></div>
      <div class="mk-tools">
        <h2 class="panel-title">เปลี่ยนการจัดวาง</h2><div data-layouts class="mk-layouts"></div>
        <div class="mk-look"><label class="tool-label">พื้น<input type="color" data-c="0"></label><label class="tool-label">เน้น<input type="color" data-c="1"></label><label class="tool-label">ตัวอักษร<input type="color" data-c="2"></label><button type="button" class="link-btn" data-swap>สลับสี</button><button type="button" class="link-btn" data-brand-colors>สีแบรนด์</button></div>
        <label class="tool-label">ฟอนต์<select class="field" data-f="fontFace">${Object.keys(C.FONTS).map((n) => `<option>${n}</option>`).join('')}</select></label>
        ${[['head', 'พาดหัว', 2], ['sub', 'คำโปรย', 2], ['points', 'จุดเด่น บรรทัดละข้อ', 3]].map(([k, n, r]) => `<label class="tool-label">${n}<textarea class="field" rows="${r}" data-copy="${k}"></textarea></label>`).join('')}
        <div class="sb-grid"><label class="tool-label">ตัวเลขเด่น<input class="field" data-copy="number"></label><label class="tool-label">ปุ่ม<input class="field" data-copy="cta"></label></div>
        <label class="tool-label">สั่งแก้ภาพ<input class="field" data-f="edit" placeholder="เช่น เปลี่ยนฉากเป็นตอนเย็น เพิ่มใบไม้"></label>
        <div class="step-actions mk-left"><button type="button" class="btn-line" data-edit-one>แก้ภาพนี้</button><button type="button" class="btn-line" data-regen>สร้างภาพใหม่</button></div>
        <details><summary>ใช้ไฟล์ฟอนต์ของคุณ</summary><input type="file" accept=".ttf,.otf,.woff2" data-custom-font></details>
      </div>
    </section>
    <section class="card p-5 mk-out">
        <h2 class="panel-title">นำไปใช้</h2>
        <div class="step-actions mk-left"><button type="button" class="btn-main" data-canva-send hidden>ส่งเข้า Canva</button><button type="button" class="btn-main" data-claude-auto>ให้ Claude สร้างใน Canva</button><button type="button" class="btn-line" data-pptx>PPTX แก้ได้ทุกชิ้น</button><button type="button" class="btn-line" data-download>PNG</button><button type="button" class="btn-line" data-pdf>PDF</button><button type="button" class="btn-line" data-cal>เพิ่มลงปฏิทิน</button></div>
        <p class="panel-note">ไฟล์ PPTX นำเข้า Canva ได้ที่ปุ่มอัปโหลดของ Canva ข้อความและภาพจะแยกชิ้นให้แก้ต่อ</p>
        <p data-canva-out hidden><a class="btn-line" target="_blank" rel="noopener">เปิดงานที่ส่งเข้า Canva</a> <a class="btn-line" target="_blank" rel="noopener" hidden>เปิดภาพเต็มใบ</a></p>
        <div data-canva-link></div>
        <details data-canva-box><summary>คำสั่งสำหรับ Claude และลิงก์ Canva</summary>
          ${input('claudeExtra', 'บอก Claude เพิ่ม', 'เช่น เอาปุ่มออก ขยายตัวเลข')}
          <label class="tool-label">คำสั่งที่จะส่ง<textarea class="field" readonly rows="8" data-claude-preview></textarea></label>
          <div class="step-actions mk-left"><button type="button" class="btn-line" data-claude-copy>คัดลอกคำสั่ง</button><button type="button" class="btn-line" data-claude-edit-copy>คัดลอกคำสั่งแก้งานเดิม</button><a class="btn-line" href="https://claude.ai/new" target="_blank" rel="noopener">เปิด Claude ในเบราว์เซอร์</a></div>
          <label class="tool-label">ลิงก์งาน Canva ที่เสร็จแล้ว<input class="field" data-f="canvaUrl" placeholder="https://www.canva.com/design/..."></label>
          <div class="step-actions mk-left"><button type="button" class="btn-line" data-canva-save>บันทึกลิงก์</button><button type="button" class="btn-line" data-canva-embed-btn>ดูในหน้านี้</button><a class="btn-line" data-canva-open href="https://www.canva.com/" target="_blank" rel="noopener">เปิดใน Canva</a></div>
          <iframe data-canva-iframe title="งาน Canva" loading="lazy" allowfullscreen hidden></iframe>
        </details>
        <details data-fb-box><summary>ดูตัวอย่างในฟีด Facebook</summary><div class="mk-fb"><div class="mk-fb-top"><i data-fb-avatar></i><span><b data-fb-name></b><small>เมื่อสักครู่</small></span></div><p data-fb-cap></p><img data-fb-img alt=""></div></details>
    </section>`;
  if (onPage) window.mountTool('mockup', box, () => { drawUsed(); window.Canva.check().catch(() => {}); });

  const $ = (q) => box.querySelector(q);
  const el = (n) => $(`[data-f="${n}"]`);
  const f = (n) => (el(n)?.value || '').trim();
  let onSay = null;
  const say = (t) => { $('[data-status]').textContent = t; onSay?.(t); };
  const canvas = $('[data-canvas]');
  const files = {};
  const typed = new Set(); // ช่องที่ผู้ใช้พิมพ์เอง AI จะไม่เขียนทับ
  let variations = [], sel = 0, brief = null, briefOf = '', refs = [], refLook = '', items = [], drag = null, working = false, works = [], theme = null, otherBrand = false, askTheme = true, themeNote = '';
  const cur = () => variations[sel];
  const loadImg = (src) => window.Refs.decode(src);

  const usage = (calls = 0, images = 0) => {
    const u = readJson(TOKEN_KEY, {});
    const n = { calls: (u.calls || 0) + calls, images: (u.images || 0) + images };
    if (calls || images) writeJson(TOKEN_KEY, n);
    $('[data-usage]').textContent = n.images ? `ใช้ไปแล้ว ${n.images} ภาพบนเครื่องนี้` : '';
  };
  usage();

  // แบรนด์
  const applyBrand = async () => {
    const b = window.Brands.active();
    el('displayBrand').value = b.name;
    el('customer').value = b.audience || '';
    files.logo = b.logo ? [await loadImg(b.logo).then(window.Cutout.logo).catch(() => null)].filter(Boolean) : [];
    if (cur()) refresh();
  };
  const brandReady = applyBrand();
  window.addEventListener('brandsaved', applyBrand);
  $('[data-load-kit]').onclick = async () => { await applyBrand(); say(`ใช้ข้อมูลของแบรนด์ ${window.Brands.active().name} แล้ว`); };
  $('[data-save-kit]').onclick = () => {
    const patch = {};
    if (cur()) { patch.colors = [...cur().colors]; if (!cur().font.startsWith('UserFont_')) patch.fontFace = cur().font; }
    if (files.logo?.[0]) {
      const im = files.logo[0], k = Math.min(1, 400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      patch.logo = c.toDataURL('image/png');
    }
    say(window.Brands.save(patch) ? `บันทึกให้แบรนด์ ${window.Brands.active().name} แล้ว` : 'บันทึกไม่ได้ เพราะพื้นที่เก็บในเบราว์เซอร์เต็ม');
  };

  box.querySelectorAll('[data-file]').forEach((i) => {
    i.onchange = async () => {
      try {
        if (i.dataset.file === 'product') files.hero = null;
        files[i.dataset.file] = await Promise.all([...i.files].slice(0, 4).map((x) => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => loadImg(r.result).then(ok, fail); r.onerror = fail; r.readAsDataURL(x); })));
        if (i.dataset.file === 'logo') variations.forEach((v) => { v.logo = ''; v.noLogo = false; }); // โลโก้ที่อัปโหลดเองมาก่อน
        if (i.dataset.file === 'bg' && files.bg[0]) variations.forEach((v) => { v.photo = files.bg[0]; v.error = ''; });
        refresh();
      } catch { say('เปิดรูปไม่ได้'); }
    };
  });
  const seeThrough = (im) => {
    const c = document.createElement('canvas'); c.width = c.height = 24;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data;
    return [0, 23, 552, 575].some((p) => d[p * 4 + 3] < 40);
  };
  const productMode = () => (!files.product?.length ? '' : f('productMode') !== 'auto' ? f('productMode') : files.product.every(seeThrough) ? 'cut' : 'scene');

  box.addEventListener('input', (e) => { const n = e.target.dataset?.f; if (n) typed.add(n); });

  // ภาพอ้างอิงที่จะใช้: ของที่เลือกไว้ในคลังมาก่อน ถ้าไม่มีจึงค้นให้
  function drawUsed() {
    $('[data-used]').innerHTML = `${refs.map((r) => `<a ${r.url ? `href="${esc(r.url)}" target="_blank" rel="noopener"` : ''} title="${esc(r.why || r.by)}"><img src="${r.data}" alt="${esc(r.why || r.by || 'ภาพอ้างอิง')}"></a>`).join('')}<a href="#refs" class="mk-used-more">${refs.length ? 'เลือก ref เอง' : 'ยังไม่ได้ใช้ ref เลือกจากคลังภาพอ้างอิง'}</a>`;
  }

  // ชื่อตั้งต้นของพื้นที่ทำงานไม่ใช่ชื่อแบรนด์จริง ห้ามขึ้นบนภาพ
  const DEFAULT_NAME = 'แบรนด์ของฉัน';
  const brandName = () => { const n = cleanBrandName(f('displayBrand')); return n === DEFAULT_NAME ? '' : n; };
  const brandBody = () => { const b = window.Brands.active(); const n = brandName() || (b.name === DEFAULT_NAME ? 'ไม่ระบุ' : b.name); return { brand: n, displayBrand: n, tone: otherBrand ? '' : b.tone }; };
  const FILL = { headline: 'headline', sub: 'sub', price: 'number', cta: 'cta', goal: 'goal', customer: 'customer' };

  async function analyse() {
    const content = f('content') || [f('product'), f('need'), f('benefits')].filter(Boolean).join('\n');
    if (!content) throw new Error('วางเนื้อหาโพสต์หรือพิมพ์โจทย์ก่อน');
    if (brief && briefOf === content) return;
    const known = [['product', 'ชื่องาน'], ...Object.keys(FILL).map((k) => [k, k]), ['benefits', 'points'], ['need', 'รายละเอียด']].filter(([k]) => f(k) && (typed.has(k) || k === 'customer' || k === 'goal')).map(([k, n]) => `${n}: ${f(k)}`).join('\n');
    const d = await window.studioAI({ step: 'brief', ...brandBody(), content, known });
    usage(1);
    Object.entries(FILL).forEach(([k, from]) => { if (!typed.has(k) && !(k === 'customer' && f(k)) && !(k === 'goal' && f(k))) el(k).value = d[from] || ''; });
    if (!typed.has('benefits')) el('benefits').value = (d.points || []).join('\n');
    if (!f('product')) { el('product').value = d.headline; calLabel(); }
    brief = d; briefOf = content;
    d.details ||= []; d.compare ||= [];
    if (d.faq) await polish([[d, 'caption'], ...[d.details, d.compare].flatMap((l) => l.map((_, i) => [l, i, true])), ...d.faq.flatMap((x) => [[x, 'q', true], [x, 'a', true]]), ...['headline', 'sub', 'price', 'cta', 'benefits'].filter((n) => !typed.has(n)).map((n) => [el(n), 'value', n !== 'headline'])]);
    d.details = d.details.filter((x) => x.trim()); d.compare = d.compare.filter((x) => x.trim());
  }

  async function findRefs({ board = true, words = 2 } = {}) {
    await window.Refs.ready;
    const mine = board ? window.Refs.chosen() : [];
    const topic = [f('product'), f('headline'), f('sub')].filter(Boolean).join(' ');
    if (mine.length) { refs = mine; refLook = mine.map((r) => r.why).filter(Boolean).join(' / '); return ''; }
    refs = []; refLook = '';
    if (!$('[data-web-refs]').checked) return '';
    try {
      const { photos, note } = await window.Refs.search((brief?.search_words || topic).split(',').map((w) => w.trim()).filter(Boolean), words);
      if (!photos.length) return 'ค้นไม่พบภาพอ้างอิง จึงออกแบบจากเนื้อหาอย่างเดียว';
      say('กำลังดูภาพที่ค้นมาและเลือกภาพที่เข้ากับงาน');
      const got = await window.Refs.pick(photos, { topic, insight: brief?.insight });
      usage(1);
      refs = got.picks; refLook = got.look;
      return note;
    } catch (e) { return `หา ref ไม่สำเร็จ (${e.message}) จึงออกแบบจากเนื้อหาอย่างเดียว`; }
  }

  const HINT = {
    info: 'one compact hero object group centred and fully visible with wide margins, on a plain seamless backdrop',
    versus: 'wide view with the main objects in the middle, simple dark backdrop',
    gain: 'one person or one everyday object centred on a very simple background, must still read when cropped to a circle',
    life: 'candid real-life moment, one natural person in the lower two thirds with face fully visible, calm plain wall filling the top third and nothing branded in their hands',
    cover: 'main subject in the upper half, calm darker lower half', sky: 'main subject in the lower half, large calm empty upper half', side: 'vertical composition, subject centered', slant: 'subject centered slightly above the middle', frame: 'balanced editorial composition with breathing room',
    type: 'single subject centered, fully visible, plain background', arch: 'vertical composition, subject centered, headroom above', card: 'main subject in the upper right, simple lower left', ticket: 'atmospheric background texture, low detail', list: 'wide composition, subject centered', poster: 'dramatic composition, subject in the upper two thirds', bubble: 'single subject centered, fully visible'
  };
  // ฉากต้องเว้นที่ตรงกับที่ข้อความจะไปวาง
  const sceneHint = (v) => (f('ratio') === '16:9' ? 'the hero fills the right half of the frame, the left half shows only the coloured backdrop'
    : `${v.variant % 2 ? 'the hero is huge and fills the lower right two thirds of the frame' : 'the hero is huge, centred, and fills the lower two thirds of the frame'}, above it only the coloured backdrop with a soft glow and a few small floating pieces`);
  const colorName = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2;
    if (hi - lo < 28) return l > 200 ? 'soft white' : l < 60 ? 'deep black' : 'grey';
    const t = 60 * (hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4);
    return `${l < 85 ? 'deep' : l > 190 ? 'pastel' : 'vivid'} ${[[15, 'red'], [42, 'orange'], [68, 'yellow'], [165, 'green'], [200, 'teal'], [255, 'blue'], [290, 'purple'], [340, 'pink'], [361, 'red']].find(([x]) => t < x)[1]}`;
  };
  // AI คิดแค่ตัวเอกและของประกอบ ส่วนสีฉาก ความลึก และแสงกำหนดตายตัว เพราะเป็นสิ่งที่ทำให้ภาพดูแพงและหลุดง่ายที่สุด
  const sceneBrief = (v) => {
    const c = v.colors[0], tone = colorName(c), bits = sceneOnly(v.floating).slice(0, 160) || 'small glossy confetti and curling satin ribbons';
    return [
      sceneOnly(v.image_prompt).slice(0, 900),
      `The whole set is one colour: the backdrop, the walls and the glossy floor are all ${tone}, hex ${c}, richly saturated from edge to edge.`,
      `The air is full of movement: ${bits} fly around the hero at many depths, several large and blurred close to the lens, others small and sharp behind it.`,
      `Composition: ${sceneHint(v)}. Low three-quarter camera angle, 50mm lens.`,
      `Warm key light from the upper left, a bright ${tone} glow behind the hero, crisp mirror-like reflections and soft contact shadows on the floor.`,
      'Style: luxury 3D advertising key visual, polished product render, high contrast. Mood: festive, generous, premium. All surfaces are plain and unmarked.'
    ].join(' ');
  };
  // โฆษณาทั้งใบ: Canva วาดภาพ ตัวหนังสือสามมิติ และไอคอนเป็นชิ้นเดียวกัน จึงต้องบอกข้อความทุกตัว
  const adKind = (v) => (v.layout === 'ready' ? v.kind : v.layout === 'versus' || v.layout === 'info' ? v.layout : 'promo');
  function adParts(v) {
    const kind = adKind(v), row = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const own = v.copy.points, pick = (name) => row(textKind(v.layout === 'ready' ? v.kind : v.layout) === name ? own : v.texts?.[name]);
    if (kind === 'versus') {
      const cells = pick('compare').map((x) => x.split('|').map((y) => y.trim())), names = cells.find((x) => x.length === 2), rows = cells.filter((x) => x.length === 3).slice(0, 4);
      if (names && rows.length > 1) return { kind, names, rows };
    }
    if (kind === 'info') {
      const items = pick('details').slice(0, 4).map((x) => { const [a, ...rest] = x.split(':'); return [a.trim(), rest.join(':').trim()]; });
      if (items.length > 2) return { kind, items };
    }
    return { kind: 'promo', points: pick('points').slice(0, 3) };
  }
  const flat = (t) => String(t || '').replace(/["“”\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  function adTexts(v) {
    const p = adParts(v), c = v.copy, mark = v.logo || (!v.noLogo && files.logo?.[0]);
    const extra = p.kind === 'versus' ? [...p.names, ...p.rows.flat()] : p.kind === 'info' ? p.items.flat() : [...p.points, c.number && ![c.head, c.sub, ...p.points].join(' ').includes(c.number) ? c.number : ''];
    return [c.head, p.kind === 'promo' ? c.sub : '', ...extra, c.cta, mark ? '' : c.brand].map(flat).filter(Boolean);
  }
  function adBrief(v) {
    const p = adParts(v), q = (t) => `"${flat(t)}"`, c = v.copy, [base, pop] = v.colors, tone = colorName(base), logo = v.logo || (!v.noLogo && files.logo?.[0]), wide = f('ratio') === '16:9';
    const hero = sceneOnly(v.image_prompt).slice(0, 700), all = adTexts(v), number = all.includes(flat(c.number)) && p.kind === 'promo' && !p.points.includes(c.number) ? c.number : '';
    const lead = `The headline ${q(c.head)} is the biggest thing in the frame: huge chunky inflated 3D Thai lettering with a thick contrasting outline and glossy highlights, on one or two lines. The letter faces are white or bright yellow-gold, never the colour of the background${v.big && c.head.includes(v.big) ? `. The word ${q(v.big)} is even larger and in the other of those two colours` : ''}.`;
    const body = p.kind === 'versus' ? [
      `A split-screen comparison infographic: left half ${tone} (${base}), right half a much darker shade of the same colour. ${lead} It spans both halves at the top.`,
      `Under it one large detailed 3D object group for each side, and a starburst badge reading "VS" sits between them. Subject: ${hero}`,
      `White name plates: left ${q(p.names[0])}, right ${q(p.names[1])}.`,
      `Below, ${p.rows.length} rows of white rounded cards, each card with its own detailed 3D icon beside large dark text, and a yellow pill with the topic between the two cards: ${p.rows.map(([t, l, r], i) => `row ${i + 1}: pill ${q(t)}, left card ${q(l)}, right card ${q(r)}`).join('; ')}.`
    ] : p.kind === 'info' ? [
      `A rich infographic poster on a ${tone} (${base}) background. ${lead}`,
      `One large 3D object group that shows the topic sits beside the headline. Subject: ${hero}`,
      `Below, ${p.items.length} white rounded cards, each with its own large detailed 3D illustration that explains it, a bold title and a smaller line: ${p.items.map(([a, b], i) => `card ${i + 1}: title ${q(a)}${b ? `, line ${q(b)}` : ''}`).join('; ')}.`
    ] : [
      `${lead} It sits ${wide ? 'on the left half' : 'across the top third'}.`,
      `Hero, huge and slightly overlapping the lower edge of the lettering without hiding any letter: ${hero}`,
      v.variant % 2 ? 'Style: cinematic luxury 3D product render, dramatic light rays, mirror-like reflections.' : 'Style: cheerful high-end 3D render like a big brand campaign, glossy and playful.',
      `The whole set is one colour: ${tone} (${base}) in light and deep shades with ${colorName(pop)} accents, sunburst rays and soft clouds behind, ${sceneOnly(v.floating).slice(0, 160) || 'glossy confetti and ribbons'} flying at many depths, some large and blurred near the lens.`,
      c.sub ? `A curved ribbon banner near the headline reads ${q(c.sub)}.` : '',
      number ? `A glossy round badge reads ${q(number)}.` : '',
      p.points.length ? `Along the bottom a rounded strip holds ${p.points.length} benefits side by side, each with a simple line icon: ${p.points.map(q).join(', ')}.` : ''
    ];
    return [
      `A finished, professional Thai social media advertisement, ${{ '1:1': 'square', '4:5': 'portrait 4:5', '9:16': 'vertical story 9:16', '16:9': 'landscape 16:9' }[f('ratio')]}.`,
      ...body,
      c.cta ? `A glossy button reads ${q(c.cta)}.` : '',
      logo ? 'Keep the top left corner a plain clean area for a logo that is added later, and draw no logo or brand name.' : c.brand ? `The brand name ${q(c.brand)} appears once, small, as plain text.` : '',
      'Keep the bottom right corner free of text. Keep every text at least 5% away from the edges, large and readable on a phone.',
      `Spell the Thai exactly as written, with every vowel and tone mark. The only text in the image is: ${all.map(q).join(', ')}${p.kind === 'versus' ? ', "VS"' : ''}. No other words, numbers, prices, logos or watermarks. Coins, bars, screens and signs are blank. No mascots or cartoon characters.`
    ].filter(Boolean).join(' ');
  }

  // รุ่นภาพที่ละเอียดกว่ากินโควตาฟรีราว 13 เท่า จึงใช้กับภาพหลักวันละไม่เกิน 4 ภาพ ที่เหลือพอให้รุ่นเร็วทำต่อทั้งวัน
  const BEST_KEY = 'mcis_best_images_v1', BEST_DAY = 4;
  const bestLeft = () => { const b = readJson(BEST_KEY, {}); return BEST_DAY - (b.day === new Date().toISOString().slice(0, 10) ? b.n : 0); };
  const useBest = () => { const n = bestLeft(); if (n <= 0) return false; writeJson(BEST_KEY, { day: new Date().toISOString().slice(0, 10), n: BEST_DAY - n + 1 }); return true; };
  async function makeImage(prompt, inputs = [], best = false) {
    const small = inputs.slice(0, 4).map((im) => { const k = Math.min(1, 511 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.floor(im.width * k)); c.height = Math.max(1, Math.floor(im.height * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.88).split(',')[1]; });
    const image = await window.Canva.picture({ prompt, ratio: f('ratio'), refs: small, best: () => best && useBest(), needRefs: small.length > 0 });
    usage(0, 1);
    return loadImg(image);
  }
  // ตัวหนังสือไทยหรือข้อความในเครื่องหมายคำพูดใน prompt ทำให้โมเดลวาดตัวหนังสือเพี้ยนลงในภาพ
  const sceneOnly = (s) => String(s || '').replace(/["“”][^"“”]*["“”]/g, '').replace(/[\u0E00-\u0E7F]+/g, '').replace(/\s+/g, ' ').trim();
  const hasText = async (im) => {
    const k = Math.min(1, 768 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return window.studioAI({ step: 'check_image', brand: '-', refs: [c.toDataURL('image/jpeg', 0.8).split(',')[1]] }).then((d) => d.text === 'yes', () => false);
  };
  // อ่านตัวหนังสือในโฆษณาเทียบกับข้อความจริง คืนค่าว่างเมื่อถูกทุกตัว
  async function proof(v, im) {
    const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const d = await window.studioAI({ step: 'check_ad', brand: '-', texts: adTexts(v), refs: [c.toDataURL('image/jpeg', 0.88).split(',')[1]] });
    usage(1);
    return d.text === 'yes' ? '' : d.why || 'สะกดไม่ตรง';
  }
  // คืน true เมื่อได้โฆษณาที่ตัวสะกดผ่าน ตรวจไม่ได้ถือว่าไม่ผ่าน เพราะคำผิดในภาพแก้ทีหลังไม่ได้
  async function shootAd(v, tries, ask = '') {
    let wrong = '';
    for (let i = 0; i < tries; i++) {
      const im = await loadImg(await window.Canva.ad({ prompt: `${adBrief(v)}${ask ? ` Change requested by the client: ${flat(ask)}.` : ''}${wrong ? ' The previous attempt had misspelled or missing text, so render every Thai text with extra care.' : ''}`, ratio: f('ratio') }));
      usage(0, 1);
      wrong = await proof(v, im);
      if (!wrong) { v.photo = im; v.cut = false; v.smudge = false; return true; }
    }
    return false;
  }
  // ภาพโฆษณามีตัวหนังสือในตัว ใช้เป็นพื้นของการจัดวางอื่นไม่ได้ เก็บไว้แยกกันจะได้สลับไปมาโดยไม่ต้องสร้างใหม่
  const stash = new WeakMap();
  function swap(v, id) {
    const from = v.layout === 'ready', to = id === 'ready';
    if (from !== to) {
      const keep = stash.get(v) || {};
      keep[from] = [v.photo, v.cut, v.smudge]; stash.set(v, keep);
      [v.photo, v.cut, v.smudge] = keep[to] || [null, false, false];
      if (to) v.kind = adKind(v);
    }
    setLayout(v, id);
  }

  async function shoot(v, once = false) {
    if (v.layout === 'ready') {
      if (await shootAd(v, once ? 1 : 2).catch(() => false)) return;
      if (once) throw new Error('โฆษณาที่ได้สะกดไม่ตรงหรือ Canva ยังสร้างไม่ได้');
      if (v.photo) throw new Error('ภาพใหม่สะกดไม่ตรงหรือ Canva ยังสร้างไม่ได้ จึงเก็บภาพเดิมไว้');
      setLayout(v, v.kind === 'promo' ? 'scene' : v.kind); // ใช้ภาพเปล่าแล้วให้เว็บวางข้อความเองแทน
    }
    if (files.bg?.[0]) { v.photo = files.bg[0]; return; }
    const alone = C.SHOW.includes(v.layout);
    if (alone || (v.layout === 'gain' && heroOf(v))) {
      // มีรูปสินค้าจริงอยู่แล้ว ไม่ต้องสร้างภาพ
      const own = heroOf(v);
      if (own) { v.photo = own; v.cut = true; v.smudge = false; return; }
      const ask = `${sceneOnly(v.image_prompt)} Studio product photograph of that one single object only, whole object visible with wide margin on every side, centered, three-quarter view, on a seamless pure white background. No hands, no people, no props, plain unmarked surfaces, no writing of any kind.`;
      let shot = await makeImage(ask);
      v.smudge = await hasText(shot);
      if (v.smudge && !once) {
        const again = await makeImage(`${ask} The object is completely blank, without engraving, label or logo.`).catch(() => null);
        if (again) { shot = again; v.smudge = await hasText(again); }
      }
      const cut = window.Cutout.from(shot);
      v.photo = cut ? await loadImg(cut.toDataURL('image/webp', 0.9)) : shot;
      v.cut = Boolean(cut);
      return;
    }
    v.cut = false;
    const scene = productMode() === 'scene';
    const ad = v.layout === 'scene', best = ad && (once || v.lead || onPage);
    const prompt = [
      ad ? sceneBrief(v) : `${sceneOnly(v.image_prompt).slice(0, 1400)} Composition: ${HINT[v.layout] || ''}. Pure photographic scene, refined lighting, plain unmarked surfaces, no writing of any kind.`,
      ad && productMode() === 'cut' ? 'An empty round display podium stands in the centre, ready for a product.' : '',
      scene ? 'Use the exact product shown in the attached image as the hero, keep its shape, colors and label unchanged.' : ''
    ].filter(Boolean).join(' ');
    const dye = async (im) => { const c = ad && !scene ? window.Cutout.tint(im, v.colors[0]) : null; return c ? loadImg(c.toDataURL('image/jpeg', 0.93)) : im; };
    v.photo = await dye(await makeImage(prompt, scene ? files.product : [], best));
    v.smudge = false;
    if (scene || !await hasText(v.photo)) return;
    if (once) { v.smudge = true; return; }
    // มีตัวหนังสือปน สร้างใหม่ให้หนึ่งครั้ง
    const again = await makeImage(`${prompt} Empty walls and blank background, objects without labels.`).catch(() => null);
    if (again) v.photo = await dye(again);
    v.smudge = !again || await hasText(again);
  }

  // โลโก้จากคลังแบรนด์ติดไปกับแต่ละแบบ ต้องเปิดภาพให้พร้อมก่อนวาด
  const marks = new Map();
  const heroOf = (v) => {
    if (files.product?.length) { files.hero ||= files.product.map((im) => window.Cutout.from(im)).filter(Boolean); if (files.hero[0]) return files.hero[(v.slot2 || 0) % files.hero.length]; }
    const mine = window.Themes.products(v.who || '');
    return mine.length ? marks.get(mine[(v.slot2 || 0) % mine.length]) || null : null;
  };
  let hand = null;
  const getReady = (list) => Promise.all(list.flatMap((v) => [C.loadFont(v.font), hand || loadImg('/img/hand.webp').then((im) => { hand = im; }, () => {}), ...window.Themes.products(v.who || '').filter((p) => !marks.has(p)).map((p) => loadImg(p).then((im) => marks.set(p, im), () => {})), v.logo && !marks.has(v.logo) ? loadImg(v.logo).then((im) => marks.set(v.logo, window.Cutout.logo(im)), () => {}) : null]));
  // อินโฟกราฟิกและตารางเทียบใช้ข้อความคนละชุดกับข้อดีสั้น ๆ เปลี่ยนการจัดวางเมื่อไรก็หยิบชุดที่ตรงกัน
  const textKind = (id) => (id === 'info' ? 'details' : id === 'versus' ? 'compare' : 'points');
  const kindOf = (v, id = v.layout) => textKind(id === 'ready' ? v.kind : id);
  const pointsFor = (v, layout) => (kindOf(v, layout) === kindOf(v) ? v.copy.points : v.texts?.[kindOf(v, layout)] || (layout === 'versus' ? '' : v.texts?.points || v.copy.points));
  // ข้อดีที่พูดซ้ำพาดหัวไม่บอกอะไรเพิ่ม ตัดออกเว้นแต่ผู้ใช้พิมพ์เอง
  const fresh = (points, head) => {
    if (typed.has('benefits')) return points;
    const flat = (t) => String(t).replace(/[^ก-๙a-z0-9%]/gi, '').toLowerCase(), all = flat(head);
    return points.split('\n').filter((p) => flat(p) && !all.includes(flat(p))).join('\n');
  };
  const setLayout = (v, id) => {
    const points = pointsFor(v, id);
    v.texts = { ...v.texts, [kindOf(v)]: v.copy.points };
    v.copy.points = points; v.layout = id;
  };
  const spec = (v, layout = v.layout, ratio = f('ratio')) => ({ layout, variant: v.variant || 0, ratio, font: v.font, colors: v.colors, hand, cut: Boolean(v.cut), hero: heroOf(v), copy: { ...v.copy, big: v.big, points: pointsFor(v, layout).split('\n').map((s) => s.trim()).filter(Boolean) }, photo: (layout === 'ready') === (v.layout === 'ready') ? v.photo : null, note: v.ai && v.photo && !(['road', 'stage', 'gain'].includes(layout) && heroOf(v)) && v.photo !== files.bg?.[0] ? window.Creator.LABEL : '', logo: (v.logo && marks.get(v.logo)) || (v.noLogo ? null : files.logo?.[0]), products: productMode() === 'cut' ? files.product : [] });
  // ชิ้นที่อยู่กลุ่มเดียวกันย้ายพร้อมกัน จำระยะที่ลากไว้ แม้แก้ข้อความแล้ววางใหม่
  const moveKey = (list, it) => (it.g ? list.find((x) => x.g === it.g && x.key)?.key : it.key) || '';
  const compose = (v, ratio) => { const list = C.build(spec(v, v.layout, ratio)); list.forEach((it) => { const m = !it.fixed && v.moves[moveKey(list, it)]; if (m) { it.x += m[0]; it.y += m[1]; } }); return list; };

  // รู้ว่าเป็นงานของแบรนด์ไหน แล้วใช้สีในคลัง ถ้ายังไม่มีค่อยหา
  async function findBrand() {
    if (!askTheme) return;
    const T = window.Themes, told = cleanBrandName(/^(-|ไม่ระบุ|ไม่มี)?$/.test(brief?.brand || '') ? '' : brief.brand);
    if (!typed.has('displayBrand') && !brandName()) el('displayBrand').value = told || T.nameIn(`${f('content')} ${f('campaignInternal')}`) || DEFAULT_NAME;
    const name = brandName();
    theme = null; themeNote = ''; otherBrand = Boolean(name) && !T.isActive(name);
    if (!name) return;
    if (!T.known(name) && !T.missed(name)) {
      say(`กำลังหาสีของแบรนด์ ${name}`);
      try { await T.find({ name, query: brief?.logo_query, about: f('content') }, { colors: [], images: [] }); } catch (e) { themeNote = e.message; }
    }
    const t = T.get(name);
    if (t) theme = { colors: t.colors, font: t.font || '', logo: T.markOf(t) };
    drawTheme();
  }
  function drawTheme() {
    const name = brandName();
    $('[data-theme]').innerHTML = !onPage || !brief ? '' : name ? window.Themes.row(name, { note: themeNote, find: true, busy: working })
      : '<form class="card ap-theme" data-ask><div><b>โพสต์นี้เป็นของแบรนด์ไหน</b><p class="panel-note">ไม่พบชื่อแบรนด์ในเนื้อหา สีตอนนี้จึงเป็นสีที่ AI เลือกเอง ใส่ชื่อแล้วระบบจะหาสีและเปลี่ยนให้โดยไม่สร้างภาพใหม่</p></div><div class="rf-row"><input class="field" name="who" required aria-label="ชื่อแบรนด์" placeholder="ชื่อแบรนด์"><button class="btn-main">ใช้สีแบรนด์นี้</button></div></form>';
  }
  if (onPage) {
    $('[data-theme]').onchange = async (e) => { e.stopPropagation(); const t = await window.Themes.edit(e); if (t) say(t); };
    $('[data-theme]').onclick = async (e) => {
      if (!e.target.closest('[data-find]')) return window.Themes.edit(e);
      if (working) return;
      const name = brandName();
      e.target.disabled = true; themeNote = '';
      try { await window.Themes.find({ name, query: brief?.logo_query, about: f('content') }, { colors: [], images: [] }, true); say(`จำสีและโลโก้ของ ${name} ไว้แล้ว`); } catch (err) { themeNote = err.message; }
      drawTheme();
    };
    $('[data-theme]').onsubmit = async (e) => {
      e.preventDefault();
      if (working) return;
      const who = e.target.elements.who.value.trim();
      if (!who) return;
      el('displayBrand').value = who; typed.add('displayBrand'); askTheme = true;
      variations.forEach((v) => { if (!v.copy.brand) v.copy.brand = brandName(); });
      await findBrand();
      const t = window.Themes.get(brandName());
      if (t && variations.length) { window.Themes.apply(variations, null, t); await getReady(variations); }
      if (variations.length) { drawGrid(); refresh(); }
      drawTheme();
      say(t ? `ใช้สีของ ${brandName()} แล้ว` : `ยังหาสีของ ${brandName()} ไม่ได้ อัปโหลดโลโก้หรือตั้งสีเองได้ในแถบสี`);
    };
    window.addEventListener('brandtheme', async ({ detail: { name, before, after } }) => {
      if (name !== brandName()) return;
      if (!after) { drawTheme(); if (variations.length && !working) { await getReady(variations); drawGrid(); refresh(); } return; }
      theme = { colors: after.colors, font: after.font || '', logo: window.Themes.markOf(after) };
      drawTheme();
      if (!variations.length || working) return;
      window.Themes.apply(variations, before, after);
      await getReady(variations);
      drawGrid(); refresh();
    });
  }

  // แผน แคปชัน คำถามลูกค้า และตัวอย่างงานที่ใช้
  const Kit = window.CreatorKit;
  const source = () => [f('content'), f('need'), f('campaignInternal'), brandName(), ...['product', 'headline', 'sub', 'price', 'benefits', 'cta'].filter((n) => typed.has(n)).map(f)].join('\n');
  function drawPlan() {
    $('[data-plan]').innerHTML = brief ? `${Kit.block('แคปชันพร้อมโพสต์', brief.caption)}${Kit.block('คำถามที่ลูกค้าน่าจะถาม', Kit.faqText(brief.faq))}` : '';
  }
  // แก้ข้อความที่ตรวจไม่ผ่านให้เอง ช่องที่ผู้ใช้พิมพ์จะไม่ถูกแตะ
  const polish = (fields) => Kit.fix(fields, source(), brandName());
  const drawCheck = () => { const v = cur(); $('[data-check]').innerHTML = v && brief ? Kit.checks(Kit.review({ kind: 'image', brief, variations: [v] }, source())) : ''; };
  $('[data-ai-label]').onchange = (e) => { variations.forEach((v) => { if ('ai' in v) v.ai = e.target.checked; }); if (variations.length) { drawGrid(); refresh(); } };

  // เปิดดูงานที่จัดเสร็จแล้วเหมือนคนตรวจงาน แก้แบบที่ไม่ผ่าน แล้วดูซ้ำหนึ่งรอบ
  // ต่อโพสต์: ตรวจไม่เกิน 2 รอบ และสร้างภาพเพิ่มไม่เกิน 2 ภาพ ตรวจไม่ได้ก็ส่งงานตามเดิม
  const PASS = 7;
  const mark = (v) => JSON.stringify([v.layout, v.copy, v.moves, v.colors, v.font]);
  async function judge(list) {
    const shots = list.map((v) => {
      const big = document.createElement('canvas'), c = document.createElement('canvas');
      C.draw(big, compose(v), f('ratio'));
      const k = 720 / Math.max(big.width, big.height);
      c.width = Math.round(big.width * k); c.height = Math.round(big.height * k);
      c.getContext('2d').drawImage(big, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.85).split(',')[1];
    });
    const d = await window.studioAI({
      step: 'review', brand: brandName() || '-', topic: f('content') || f('product') || f('headline'), insight: brief?.insight || '', taste: window.Taste.text(brandName()), count: list.length, refs: shots,
      designs: list.map((v, i) => ({ n: i + 1, layout: v.layout, baked: v.layout === 'ready', object: C.SHOW.includes(v.layout), realProduct: Boolean(heroOf(v)), headline: v.copy.head, sub: v.copy.sub }))
    });
    usage(1);
    return list.map((v, i) => { const r = d.designs.find((x) => x.n === i + 1); return r && Number.isFinite(r.score) ? r : null; });
  }
  const lines = (t) => String(t || '').split('\n').filter((x) => x.trim()).length;
  const about = (v) => ({ head: v.copy.head, about: f('content'), points: lines(v.texts?.points ?? v.copy.points), rows: lines(v.texts?.compare) - 1, hero: Boolean(heroOf(v)), big: v.big, brand: brandName() });
  async function review() {
    if (!$('[data-review]').checked) return;
    const batch = variations, list = batch.filter((v) => v.photo && !v.score);
    if (!list.length) return;
    const gone = () => batch !== variations;
    try {
      say('AI กำลังตรวจภาพที่ทำเสร็จ');
      const before = list.map(mark), notes = await judge(list);
      if (gone()) return;
      const fixed = [];
      let images = 0;
      for (const [i, v] of list.entries()) {
        const r = notes[i];
        if (!r) continue;
        v.score = r.score; v.verdict = r.score < PASS ? r.why : '';
        if (r.score >= PASS || mark(v) !== before[i]) continue; // ผ่านแล้ว หรือผู้ใช้แก้เองระหว่างตรวจ
        const baked = v.layout === 'ready', old = { layout: v.layout, photo: v.photo, cut: v.cut, smudge: v.smudge, image_prompt: v.image_prompt, big: v.big, texts: v.texts, copy: { ...v.copy }, score: v.score, verdict: v.verdict };
        const real = v.photo === files.bg?.[0] || ([...C.SHOW, 'gain'].includes(v.layout) && heroOf(v)); // รูปของผู้ใช้เอง สร้างใหม่ไม่ได้
        const no = [...window.Taste.avoid(), ...batch.map((x) => x.layout).filter((x) => !['scene', 'ready'].includes(x)), ...Object.keys(C.LAYOUTS).filter((x) => !C.fits(x, about(v)))];
        const head = String(r.headline || '').trim();
        if (r.issue === 'photo' && !real && images < 2 && sceneOnly(r.image_prompt).length > 20) {
          images++;
          say(`กำลังแก้แบบที่ ${batch.indexOf(v) + 1}: ${r.why}`);
          v.image_prompt = r.image_prompt; v.busy = true; drawGrid();
          try { await shoot(v, true); } catch { Object.assign(v, old); v.busy = false; continue; }
          v.busy = false;
          if (v.smudge) { Object.assign(v, old); continue; } // ภาพใหม่มีตัวหนังสือปน
        } else if (r.issue === 'words' && !baked && !typed.has('headline') && head.length > 3) {
          v.copy.head = head; v.big = head.includes(r.big) ? r.big : '';
          await polish([[v.copy, 'head']]);
        } else if (r.issue === 'layout' && !baked && C.LAYOUTS[r.layout] && !no.includes(r.layout)) {
          setLayout(v, r.layout);
        } else continue;
        if (gone()) return;
        fixed.push([v, old, mark(v)]);
      }
      if (fixed.length) {
        say('AI กำลังตรวจแบบที่แก้แล้ว');
        const again = await judge(fixed.map(([v]) => v)).catch(() => []);
        if (gone()) return;
        fixed.forEach(([v, old, now], i) => {
          const r = again[i];
          if (r && r.score < old.score && mark(v) === now) Object.assign(v, old); // แก้แล้วแย่ลง ใช้ของเดิม
          else { v.score = r?.score || PASS; v.verdict = r && r.score < PASS ? r.why : ''; }
        });
      }
      // แบบที่ดีที่สุดมาก่อน
      const at = sel ? cur() : null;
      batch.sort((a, b) => (b.score || 0) - (a.score || 0));
      sel = at ? batch.indexOf(at) : 0;
    } catch { /* AI ไม่ว่างหรือโควตาหมด ส่งงานตามเดิม */ }
    if (gone()) return;
    batch.forEach((v) => { v.busy = false; });
    drawGrid(); refresh();
  }

  async function design(edit = '') {
    const b = window.Brands.active(), topic = [f('content'), f('product'), f('need')].join(' '), lock = $('[data-lock]').checked, own = lock && b.colors?.length === 3 ? null : theme;
    const avoid = window.Taste.avoid(), who = brandName();
    // ให้ AI เลือกได้เฉพาะแนวที่เข้ากับเรื่องนี้และของที่มีจริง
    await getReady([{ font: 'Prompt', who }]);
    const real = Boolean(heroOf({ who })), headNow = f('headline') || f('product'), facts = { head: headNow, about: topic, points: Math.max(lines(el('benefits').value), brief?.details?.length || 0), rows: (brief?.compare?.length || 0) - 1, hero: real, brand: who };
    const can = Object.keys(C.LAYOUTS).filter((x) => !avoid.includes(x) && C.fits(x, { ...facts, head: `${headNow} ${topic}` }));
    // เรื่องให้ความรู้ได้อินโฟกราฟิกหรือตารางเทียบหนึ่งแบบ ที่เหลือเป็นฉากโฆษณา สลับกับแนวที่ AI เลือกเอง
    const want = Number(f('varCount')), teach = [facts.rows >= 2 && 'versus', brief?.details?.length >= 3 && 'info'].find((x) => can.includes(x));
    const plan = Array.from({ length: want }, (_, i) => (teach && i === 1 ? teach : i % 3 === 2 && !(teach && i === 2) ? (real && ['touch', 'road', 'stage'].find((x) => can.includes(x))) || '' : can.includes('scene') ? 'scene' : ''));
    // เชื่อม Canva แล้วให้วาดโฆษณาทั้งใบ เหลือไว้หนึ่งแบบที่แก้ข้อความในเว็บได้ งานที่ต้องเห็นรูปของผู้ใช้เองไม่ใช้ทางนี้
    const ads = !files.bg?.[0] && !files.product?.length && await window.Canva.canAd() ? plan.map((x) => ['scene', 'versus', 'info'].includes(x)) : [];
    if (want > 1 && ads.length && ads.every(Boolean)) ads[want - 1] = false;
    works = Kit.pick(topic, { stage: brief?.stage });
    drawPlan();
    const d = await window.studioAI({
      step: 'art_director', examples: works.map((w) => w.id), ...brandBody(), headline: f('headline') || f('product'), sub: f('sub'), need: [f('content').slice(0, 1500), f('need')].filter(Boolean).join('\n'), benefits: f('benefits'), price: f('price'), audience: f('customer'), goal: f('goal'), mood: brief?.mood, insight: brief?.insight,
      concept: f('concept'), ratio: f('ratio'), count: Number(f('varCount')), layouts: can, plan, placed: productMode() === 'cut', avoid, realProduct: real, taste: window.Taste.text(brandName()), brandColors: (own || b).colors?.join(' ') || '', lockColors: lock || Boolean(own), look: refLook, edit: [f('extra'), edit].filter(Boolean).join(' / '), recentHistory: readJson(window.brandKey(HISTORY_KEY), []),
      refs: refs.map((r) => r.data.split(',')[1])
    });
    usage(1);
    const ok = (c, i, or) => (/^#[0-9a-f]{6}$/i.test(c) ? c : or[i]);
    const used = new Set();
    const picks = Array.from({ length: want }, (_, i) => d.variations[i] || d.variations[i % d.variations.length]);
    let scenes = 0;
    variations = picks.map((v, at) => {
      const free = (x) => can.includes(x) && (x === 'scene' || !used.has(x)) && C.fits(x, { ...facts, head: v.headline || headNow, big: x === 'road' ? v.big : '' });
      const layout = [plan[at], v.layout, 'scene', 'gain', 'stage', 'life', 'type', 'cover', 'poster', 'bubble', ...Object.keys(C.LAYOUTS)].find((x) => C.LAYOUTS[x] && free(x)) || 'cover';
      used.add(layout);
      const texts = { points: el('benefits').value, details: (brief?.details || []).join('\n'), compare: (brief?.compare || []).join('\n') };
      const plain = ['#16324f', '#f2b035', '#ffffff'], variant = layout === 'scene' ? scenes++ : 0, nth = ['scene', 'info', 'versus', 'touch', 'road', 'life', 'gain', 'stage'].includes(layout) ? 0 : used.size - 1;
      const ad = ads[at] && ['scene', 'versus', 'info'].includes(layout);
      return {
        ...v, kind: layout === 'scene' ? 'promo' : layout, why: String(v.why || '').replace(/(ใช้\s*)?(การจัดวาง\s*)?\(?layout\s*[a-z]*\)?\s*/gi, '').trim(), layout: ad ? 'ready' : layout, variant, lead: layout === 'scene' && !variant, slot: nth, slot2: at, who: brandName(), cut: false, moves: {}, photo: null, ai: $('[data-ai-label]').checked, busy: true, error: '',
        texts, noLogo: otherBrand, logo: theme?.logo || '', font: own && C.FONTS[own.font] ? own.font : lock && C.FONTS[b.fontFace] ? b.fontFace : C.FONTS[v.font] ? v.font : 'Prompt',
        colors: own ? window.Themes.palette(own.colors, nth) : lock && b.colors?.length === 3 ? [...b.colors] : [v.bg, v.accent, v.ink].map((c, i) => ok(c, i, plain)),
        copy: { head: typed.has('headline') && f('headline') ? f('headline') : v.headline || f('headline') || f('product'), sub: typed.has('sub') ? f('sub') : v.sub, points: textKind(layout) === 'points' ? fresh(texts.points, `${v.headline || ''}${headNow}${f('price')}`) : texts[textKind(layout)] || texts.points, number: f('price'), cta: f('cta'), brand: brandName() }
      };
    });
    await polish(variations.flatMap((v) => [...(typed.has('headline') ? [] : [[v.copy, 'head']]), ...(typed.has('sub') ? [] : [[v.copy, 'sub', true]])]));
    variations.forEach((v) => { v.made = v.colors.join(); });
    sel = 0;
    await getReady(variations);
    drawGrid(); refresh();
    writeJson(window.brandKey(HISTORY_KEY), [...readJson(window.brandKey(HISTORY_KEY), []), ...variations.map(({ style_name, layout, medium }) => ({ style_name, layout, medium }))].slice(-5));
    await shootAll();
    await review();
  }
  // สร้างเฉพาะแบบที่ยังไม่มีภาพ
  async function shootAll() {
    const queue = variations.filter((v) => !v.photo);
    let done = variations.length - queue.length;
    const tell = () => say(`กำลังสร้างภาพ ${done} จาก ${variations.length}`);
    tell();
    const batch = variations;
    await Promise.all([1, 2].map(async () => {
      while (queue.length) {
        const v = queue.shift();
        v.busy = true; v.error = '';
        try { await shoot(v); } catch (e) { v.error = e.message; }
        v.busy = false; done++;
        if (batch !== variations) return;
        tell(); drawGrid(); if (v === cur()) refresh();
      }
    }));
  }

  $('[data-make]').onclick = async () => {
    if (working) return;
    if (!f('content') && !f('product') && !f('headline')) { say('วางเนื้อหาโพสต์หรือพิมพ์โจทย์ก่อน'); el('content').focus(); return; }
    working = true;
    $('[data-make]').disabled = true;
    try {
      say('กำลังอ่านเนื้อหาและวิเคราะห์กลุ่มลูกค้า');
      await analyse();
      $('[data-brief]').hidden = false;
      $('[data-insight]').textContent = brief?.insight || '';
      await findBrand();
      say('กำลังหาภาพอ้างอิง');
      const warn = await findRefs();
      drawUsed();
      say('กำลังคิดแนวออกแบบ');
      await design();
      const good = variations.filter((v) => v.photo).length;
      say([warn, themeNote && `ยังหาสีของแบรนด์ไม่ได้: ${themeNote}`, good ? `เสร็จแล้ว ${good} แบบ กดแบบที่ชอบเพื่อแก้หรือนำไปใช้` : `จัดวางให้แล้วแต่สร้างภาพไม่สำเร็จ: ${variations[0]?.error || ''}`].filter(Boolean).join(' '));
    } catch (e) { say(e.message); }
    working = false;
    drawTheme();
    $('[data-make]').disabled = false;
  };

  function drawGrid() {
    const grid = $('[data-grid]');
    grid.innerHTML = variations.map((v, i) => `<div><button type="button" class="mk-tile" data-pick-var="${i}" aria-pressed="${i === sel}"><canvas></canvas><b>${esc(v.style_name)}</b><span>${v.busy ? 'กำลังสร้างภาพ' : v.error ? `สร้างภาพไม่สำเร็จ: ${esc(v.error)}` : v.smudge ? 'ภาพนี้อาจมีตัวหนังสือปน ลองสร้างภาพใหม่' : v.verdict ? `ยังไม่ผ่านการตรวจ: ${esc(v.verdict)}` : esc(v.why)}</span></button>${v.photo ? window.Taste.row(v) : ''}</div>`).join('');
    grid.querySelectorAll('canvas').forEach((c, i) => C.draw(c, compose(variations[i]), f('ratio'), 0.5));
    grid.querySelectorAll('[data-pick-var]').forEach((b) => { b.onclick = () => { sel = Number(b.dataset.pickVar); drawGrid(); refresh(); $('[data-editor]').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }; });
  }
  $('[data-grid]').onclick = (e) => { const cell = e.target.closest('[data-grid] > div'), t = cell && window.Taste.click(e, variations[[...cell.parentElement.children].indexOf(cell)]); if (t) say(t); };
  const drawTile = () => { const c = box.querySelectorAll('[data-grid] canvas')[sel]; if (c) C.draw(c, items, f('ratio'), 0.5); };

  let thumbTimer;
  function drawThumbs() {
    const v = cur();
    if (!v || !box.isConnected) return;
    $('[data-layouts]').innerHTML = Object.entries(C.LAYOUTS).filter(([id]) => id === v.layout || (id === 'ready' ? window.Canva.on && !window.Canva.dry && !files.product?.length : id !== 'versus' || lines(v.texts?.compare) >= 3)).map(([id, name]) => `<button type="button" data-layout="${id}" aria-pressed="${id === v.layout}"><canvas></canvas>${name}</button>`).join('');
    $('[data-layouts]').querySelectorAll('button').forEach((b) => {
      C.draw(b.firstChild, C.build(spec(v, b.dataset.layout)), f('ratio'), 0.13);
      b.onclick = async () => {
        if (v.busy || working) return;
        const had = v.photo, back = v.layout;
        swap(v, b.dataset.layout); v.moves = {}; drawGrid(); refresh();
        if (v.photo || !had) return;
        await redo($('[data-regen]'), v.layout !== 'ready' ? shoot : async () => { if (!await shootAd(v, 2)) throw new Error('โฆษณาที่ได้สะกดไม่ตรง จึงกลับไปใช้แบบเดิม'); })();
        if (!v.photo) { swap(v, back); drawGrid(); refresh(); }
      };
    });
  }
  // วาดแบบที่เลือกใหม่ทั้งภาพใหญ่ ภาพย่อ และช่องแก้ไข
  function refresh() {
    const v = cur();
    $('[data-editor]').hidden = !v;
    if (!v) { items = []; return; }
    items = compose(v);
    C.draw(canvas, items, f('ratio'));
    drawTile();
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(drawThumbs, 120);
    v.colors.forEach((c, i) => { $(`[data-c="${i}"]`).value = c; });
    el('fontFace').value = v.font;
    box.querySelectorAll('[data-copy]').forEach((t) => { if (document.activeElement !== t) t.value = v.copy[t.dataset.copy] || ''; });
    $('[data-reset-pos]').hidden = !Object.keys(v.moves).length;
    const shown = new Set(items.map((x) => x.key));
    const lost = [[v.copy.points.trim() && !shown.has('point0'), 'จุดเด่น'], [v.copy.cta && !shown.has('cta'), 'ปุ่ม'], [v.copy.number && !shown.has('number') && !v.copy.head.includes(v.copy.number), 'ตัวเลขเด่น'], [v.copy.sub && !shown.has('sub'), 'คำโปรย']].filter(([x]) => x).map(([, n]) => n);
    $('[data-missing]').textContent = v.layout === 'ready' ? 'ตัวหนังสือของแบบนี้อยู่ในภาพ แก้ข้อความแล้วกดสร้างภาพใหม่ ถ้าอยากแก้ทีละชิ้นให้เลือกการจัดวางอื่น หรือส่งเข้า Canva แล้วใช้ Magic Layers แยกชิ้น' : lost.length ? `การจัดวางนี้มีที่ไม่พอสำหรับ${lost.join(' และ')} เลือกแบบอื่นถ้าต้องการให้แสดง` : '';
    drawCheck();
    preview();
  }
  box.querySelectorAll('[data-copy]').forEach((t) => { t.oninput = () => { cur().copy[t.dataset.copy] = t.value; refresh(); }; });
  box.querySelectorAll('[data-c]').forEach((c) => { c.oninput = () => { cur().colors[c.dataset.c] = c.value; refresh(); }; });
  $('[data-swap]').onclick = () => { const [a, b, c] = cur().colors; cur().colors = [b, a, c]; refresh(); };
  $('[data-brand-colors]').onclick = () => { const c = (window.Themes.get(brandName()) || theme || window.Brands.active()).colors; if (c?.length !== 3) return say('ยังไม่รู้สีของแบรนด์นี้ อัปโหลดโลโก้หรือตั้งสีเองได้ในแถบสีด้านบน'); cur().colors = [...c]; refresh(); };
  el('fontFace').onchange = async () => { cur().font = el('fontFace').value; await C.loadFont(cur().font); refresh(); };
  $('[data-custom-font]').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const name = `UserFont_${Date.now()}`, face = new FontFace(name, await file.arrayBuffer());
      await face.load(); document.fonts.add(face);
      C.FONTS[name] = 700;
      el('fontFace').add(new Option(file.name, name));
      cur().font = name; refresh();
    } catch { say('โหลดไฟล์ฟอนต์ไม่สำเร็จ'); }
  };
  $('[data-reset-pos]').onclick = () => { cur().moves = {}; refresh(); };
  el('ratio').onchange = () => { if (!variations.length) return; variations.forEach((v) => { v.moves = {}; }); drawGrid(); refresh(); };

  const redo = (btn, job) => async () => {
    const v = cur();
    if (!v || v.busy) return;
    btn.disabled = true; v.busy = true; v.error = ''; drawGrid(); say('กำลังสร้างภาพ');
    try { await job(v); v.verdict = ''; say('ได้ภาพใหม่แล้ว'); } catch (e) { v.error = e.message; say(e.message); }
    v.busy = false; btn.disabled = false; drawGrid(); refresh();
  };
  $('[data-regen]').onclick = redo($('[data-regen]'), shoot);
  $('[data-edit-one]').onclick = () => {
    if (!cur()?.photo) return say('แบบนี้ยังไม่มีภาพ กดสร้างภาพใหม่ก่อน');
    if (!f('edit')) return say('พิมพ์ก่อนว่าอยากแก้อะไร');
    redo($('[data-edit-one]'), async (v) => { if (v.layout === 'ready') { if (!await shootAd(v, 2, f('edit'))) throw new Error('ภาพใหม่สะกดไม่ตรง จึงเก็บภาพเดิมไว้ ลองอีกครั้งได้'); return; } v.photo = await makeImage(`Edit the attached image: ${f('edit')}. Keep everything else the same. No text, letters, numbers or logos.`, [v.photo]); })();
  };

  // ลากย้าย
  const point = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
  const hit = ([x, y]) => [...items].reverse().find((i) => !i.fixed && moveKey(items, i) && x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h);
  canvas.onpointerdown = (e) => { const p = point(e), it = hit(p); if (it) { const key = moveKey(items, it); drag = { key, p, from: cur().moves[key] || [0, 0] }; canvas.setPointerCapture(e.pointerId); } };
  canvas.onpointermove = (e) => {
    const p = point(e);
    if (!drag) { canvas.style.cursor = hit(p) ? 'grab' : ''; canvas.style.touchAction = 'pan-y'; return; }
    cur().moves[drag.key] = [drag.from[0] + p[0] - drag.p[0], drag.from[1] + p[1] - drag.p[1]];
    items = compose(cur()); C.draw(canvas, items, f('ratio'));
  };
  canvas.onpointerup = canvas.onpointercancel = () => { if (drag) { drag = null; refresh(); } };
  canvas.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (cur() && hit(point(t))) e.preventDefault(); }, { passive: false });

  // นำไปใช้
  const fileName = (ext) => `${(f('product') || 'mockup').replace(/[^\p{L}\p{M}\p{N}]+/gu, '_').slice(0, 60)}.${ext}`;
  const ready = () => { if (cur()) return true; say('ออกแบบก่อนแล้วจึงบันทึกไฟล์'); return false; };
  $('[data-download]').onclick = () => { if (!ready()) return; const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = fileName('png'); a.click(); window.Taste.used(cur()); };
  $('[data-pptx]').onclick = () => { if (ready()) window.Taste.used(cur()); else return; C.pptx([items], f('ratio'), fileName('pptx')).catch((e) => say(e.message)); };
  if (onPage) {
    window.Canva.mount($('[data-canva-link]'), say);
    window.addEventListener('canvastate', () => { const on = window.Canva.on; $('[data-canva-send]').hidden = !on; $('[data-claude-auto]').className = on ? 'btn-line' : 'btn-main'; });
  }
  $('[data-canva-send]').onclick = async (e) => {
    if (!ready()) return;
    const v = cur(), ratio = f('ratio'), title = f('product') || v.copy.head;
    e.target.disabled = true; $('[data-canva-out]').hidden = true;
    say('กำลังส่งเข้า Canva');
    try {
      // โฆษณาทั้งใบเป็นภาพเดียว ให้ Canva แยกชิ้นก่อน แยกไม่ได้ค่อยส่งเป็นภาพ
      const split = v.layout === 'ready' && await layered(v, ratio, title).catch(() => '');
      const whole = await window.Canva.send([items], title, (pages) => C.pptx(pages, ratio)).catch((e) => { if (split) return []; throw e; }), url = split || whole[0];
      window.Taste.used(v);
      const [main, full] = $('[data-canva-out]').querySelectorAll('a');
      main.href = url; full.hidden = !split || !whole[0]; if (whole[0]) full.href = whole[0];
      $('[data-canva-out]').hidden = false;
      say(split ? 'ส่งเข้า Canva แล้วสองงาน งานแยกชิ้นแก้ได้ทุกส่วนแต่พาดหัวอาจแบนลง ส่วนภาพเต็มใบคงความสวยเดิมไว้โพสต์' : v.layout === 'ready' ? 'ส่งเข้า Canva แล้ว แบบนี้เป็นภาพเดียว เลือกภาพแล้วใช้ Magic Layers ใน Canva เพื่อแยกชิ้น' : 'ส่งเข้า Canva แล้ว ข้อความและภาพแยกชิ้นให้แก้ต่อได้');
      if (v === cur()) { el('canvaUrl').value = url; writeJson(window.brandKey(CANVA_KEY), { ...readJson(window.brandKey(CANVA_KEY), {}), [canvaKey()]: url }); syncCanva(); }
    } catch (err) { say(err.message); }
    e.target.disabled = false;
  };
  $('[data-pdf]').onclick = () => {
    if (!ready()) return;
    const w = window.open('', '_blank');
    if (!w) return say('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาต pop-up');
    w.document.write(`<title>${esc(f('product') || 'mockup')}</title><style>@page{margin:8mm}img{display:block;margin:auto;max-width:100%;max-height:96vh}</style><img src="${canvas.toDataURL('image/png')}">`);
    w.document.close();
    setTimeout(() => w.print(), 800);
    window.Taste.used(cur());
  };
  function preview() {
    if ($('[data-fb-box]').open && cur()) {
      const name = brandName() || 'ชื่อแบรนด์';
      $('[data-fb-name]').textContent = name; $('[data-fb-avatar]').textContent = name.slice(0, 2);
      $('[data-fb-cap]').textContent = brief?.caption || f('content') || f('product'); $('[data-fb-img]').src = canvas.toDataURL('image/jpeg', 0.85);
    }
    if ($('[data-canva-box]').open) $('[data-claude-preview]').value = buildClaudePrompt();
  }
  $('[data-fb-box]').ontoggle = $('[data-canva-box]').ontoggle = () => { preview(); syncCanva(); };
  el('claudeExtra').oninput = preview;

  async function layered(v, ratio, title) {
    const c = document.createElement('canvas');
    C.draw(c, compose(v, ratio), ratio, Math.min(1.7, Math.max(1, v.photo.width / 1080)));
    return window.Canva.layers(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.93)), title);
  }

  // โลโก้ที่อยู่ในบัญชี Canva แล้ว Claude หยิบไปใช้ได้จากรหัส
  const logoOf = (v) => (v ? v.logo : theme?.logo) || '';
  const stockUp = async () => { const logo = logoOf(cur()); if (logo) await window.Canva.assetOf(logo, `${brandName()} logo`).catch(() => ''); };
  function stockText(v) {
    const logo = logoOf(v), mark = window.Canva.known(logo);
    if (!logo) return '';
    return `${mark ? `- โลโก้จริง: รูปในบัญชี Canva รหัส ${mark} วางที่มุมบนซ้าย` : '- โลโก้จริง: ถ้าฉันแนบไฟล์มาให้ใช้ไฟล์นั้น ถ้าไม่มีให้เว้นมุมบนซ้ายไว้และบอกฉัน'}
- ห้ามวาดโลโก้ขึ้นเอง`;
  }
  function buildClaudePrompt(editOnly = false) {
    const v = cur(), brand = brandName() || 'แบรนด์', extra = f('claudeExtra');
    const copy = v?.copy || { head: f('headline') || f('product'), sub: f('sub'), points: f('benefits'), number: f('price'), cta: f('cta') };
    if (editOnly) return `ช่วยแก้งาน Canva ล่าสุดของแบรนด์ "${brand}" (พาดหัว "${copy.head}")\n- ${extra || 'ปรับการจัดวางให้เด่นและอ่านง่ายบนมือถือ'}\nสะกดข้อความไทยให้ตรงเดิม และแก้ในไฟล์เดิม ไม่สร้างงานใหม่`;
    const size = { '1:1': '1080×1080', '4:5': '1080×1350', '9:16': '1080×1920', '16:9': '1200×675' }[f('ratio')];
    const links = refs.filter((r) => r.url).slice(0, 4);
    return [
      `ช่วยออกแบบโพสต์ใน Canva ขนาด ${size} px ให้แบรนด์ ${brand} แล้วส่งลิงก์งานกลับมา`,
      `\nข้อความบนภาพ (สะกดตามนี้ทุกตัว ห้ามเพิ่มตัวเลขหรือเงื่อนไข)`,
      copy.head ? `- พาดหัว: ${copy.head}` : '', copy.sub ? `- คำโปรย: ${copy.sub}` : '', copy.points.trim() ? `- จุดเด่น: ${copy.points.trim().split('\n').join(' / ')}` : '', copy.number ? `- ตัวเลขเด่น: ${copy.number}` : '', copy.cta ? `- ปุ่ม: ${copy.cta}` : '- ไม่ต้องมีปุ่ม',
      `\nโจทย์`, !v && f('content') ? f('content') : '', brief?.insight ? `- ${brief.insight}` : '', f('goal') ? `- เป้าหมาย: ${f('goal')}` : '', f('customer') ? `- กลุ่มลูกค้า: ${f('customer')}` : '',
      v ? `\nแนวที่เลือกไว้: ${v.style_name}\n- แนวภาพ: ${v.medium}\n- การจัดวาง: ${C.LAYOUTS[v.layout]}\n- สี: พื้น ${v.colors[0]} เน้น ${v.colors[1]} ตัวอักษร ${v.colors[2]}\n- ฟอนต์: ${v.font.startsWith('UserFont_') ? 'ฟอนต์ไทยที่ใกล้เคียงกับแบรนด์' : v.font}` : (f('concept') ? `\nแนวภาพ: ${f('concept')}` : ''),
      stockText(v) ? `\nของประจำแบรนด์\n${stockText(v)}` : '',
      refLook ? `\nสิ่งที่หยิบจากภาพอ้างอิง: ${refLook}` : '', links.length ? `ลิงก์ภาพอ้างอิง (ดูอารมณ์และการจัดวาง ห้ามลอกงานหรือโลโก้)\n${links.map((r) => `- ${r.url}`).join('\n')}` : '',
      `\nวิธีทำ (ทำตามลำดับ)
1. ให้ตัวสร้างภาพของ Canva วาดโฆษณาทั้งใบพร้อมตัวหนังสือไทยในภาพ${v ? ` ด้วยคำสั่งนี้\n${adBrief(v)}` : ' พาดหัวเป็นตัวหนังสือสามมิติหนาใหญ่ มีของเด่นสามมิติซ้อนพาดหัวเล็กน้อย ริบบิ้น และแถบข้อดีมีไอคอน ฉากเป็นสีแบรนด์ทั้งใบ'}
2. อ่านตัวสะกดทีละคำเทียบกับข้อความด้านบน ถ้าผิดให้สร้างใหม่
3. แยกภาพนั้นเป็นชิ้น (separate image layers) เพื่อให้ฉันย้ายและแก้ทุกชิ้นได้
4. เทียบกับภาพก่อนแยก ถ้าพาดหัวกลายเป็นตัวแบน ให้สร้างเฉพาะพาดหัวสามมิติบนพื้นขาว ลบพื้นหลัง แล้ววางแทน ป้ายที่เสียให้ทำใหม่ด้วยรูปทรงและข้อความจริงของ Canva
5. ใส่คำว่า "${window.Creator.LABEL}" ตัวเล็กที่มุมภาพ แล้วดูภาพตัวอย่าง ถ้าอ่านยาก ทับกัน หรือชิดขอบ ให้แก้ก่อนส่ง`, extra ? `เพิ่มเติม: ${extra}` : ''
    ].filter(Boolean).join('\n');
  }
  const copyText = async (txt, done) => { try { await navigator.clipboard.writeText(txt); say(done); } catch { window.prompt('คัดลอกข้อความนี้', txt); } };
  $('[data-claude-copy]').onclick = () => copyText(buildClaudePrompt(), 'คัดลอกแล้ว วางในแชต Claude ได้เลย');
  $('[data-claude-edit-copy]').onclick = () => copyText(buildClaudePrompt(true), 'คัดลอกแล้ว วางต่อในแชต Claude เดิม');
  $('[data-claude-auto]').onclick = async () => {
    if (!cur() && !f('product') && !f('content')) return say('วางเนื้อหาโพสต์หรือพิมพ์โจทย์ก่อน');
    if (window.Canva.on) { say('กำลังเตรียมโลโก้ใน Canva'); await stockUp(); }
    const txt = `${buildClaudePrompt()}\n\nลงมือสร้างจนเสร็จโดยไม่ต้องถามยืนยัน เรื่องสไตล์ให้ตัดสินใจเอง`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    window.location.href = `claude://claude.ai/new?q=${encodeURIComponent(txt)}`;
    say('กำลังเปิดแอป Claude กด Enter เพื่อเริ่มสร้าง ถ้าแอปไม่เปิด ให้เปิด Claude ในเบราว์เซอร์แล้วกด Ctrl+V');
  };

  // ลิงก์ Canva ของแต่ละงาน
  const canvaKey = () => `${f('displayBrand') || 'default'}|${f('product') || 'post'}`.toLowerCase().slice(0, 120);
  const canvaLink = () => { try { const u = new URL(f('canvaUrl')); return u.protocol === 'https:' && /(^|\.)canva\.com$/i.test(u.hostname) ? u : null; } catch { return null; } };
  function syncCanva() {
    const url = readJson(window.brandKey(CANVA_KEY), {})[canvaKey()] || '';
    if (document.activeElement !== el('canvaUrl') && url) el('canvaUrl').value = url;
    $('[data-canva-open]').href = canvaLink()?.href || 'https://www.canva.com/';
  }
  $('[data-canva-save]').onclick = () => {
    const map = readJson(window.brandKey(CANVA_KEY), {});
    if (f('canvaUrl') && !canvaLink()) return say('ลิงก์นี้ไม่ใช่ลิงก์ Canva');
    if (f('canvaUrl')) map[canvaKey()] = f('canvaUrl'); else delete map[canvaKey()];
    writeJson(window.brandKey(CANVA_KEY), map); syncCanva();
    say(f('canvaUrl') ? 'บันทึกลิงก์ Canva ของงานนี้แล้ว' : 'ลบลิงก์ Canva ของงานนี้แล้ว');
  };
  $('[data-canva-embed-btn]').onclick = () => {
    const u = canvaLink();
    if (!u) return say('วางลิงก์ Canva ก่อน');
    if (!u.searchParams.has('embed')) u.searchParams.set('embed', '');
    $('[data-canva-iframe]').src = u.href; $('[data-canva-iframe]').hidden = false;
  };

  // ปฏิทิน: งานที่เปิดมาจากปฏิทินจะส่งกลับเข้ารอตรวจ ถ้าเปลี่ยนชื่องานถือเป็นงานใหม่
  let linked = null, linkedDate = '', linkedFormat = 'Static';
  const current = () => (linked && window.Calendar.get(linked.id) && linked.title === f('product') ? linked.id : '');
  function calLabel() { $('[data-cal]').textContent = current() ? 'ส่งเข้ารอตรวจ' : 'เพิ่มลงปฏิทิน'; }
  el('product').addEventListener('input', calLabel);
  $('[data-cal]').onclick = () => {
    const title = f('product') || f('headline');
    if (!title) return say('ใส่ชื่องานก่อน');
    const link = canvaLink()?.href || '', id = current();
    if (id) { if (window.Calendar.update(id, { status: 'review', ...(link ? { link } : {}) })) say('เปลี่ยนสถานะเป็นรอตรวจแล้ว'); return; }
    const r = window.Calendar.add({ title, date: linkedDate, format: linkedFormat, objective: f('goal'), need: [f('need'), f('benefits')].filter(Boolean).join('\n') || f('content').slice(0, 1000), project: f('campaignInternal'), keywords: brief?.search_words || '', link, status: 'in_progress' });
    if (!r) return;
    el('product').value = title;
    linked = { id: r.item.id, title }; calLabel();
    say(r.added ? (r.item.date ? 'เพิ่มลงปฏิทินแล้ว' : 'เพิ่มลงปฏิทินแล้ว ยังไม่กำหนดวัน') : 'งานนี้อยู่ในปฏิทินแล้ว');
  };

  function fill(c) {
    const val = (v) => (v && v !== '-' ? String(v) : '');
    ['headline', 'sub', 'price', 'benefits', 'need', 'cta', 'extra', 'edit', 'canvaUrl', 'claudeExtra'].forEach((n) => { el(n).value = ''; });
    typed.clear();
    el('product').value = val(c.title);
    el('content').value = [val(c.title), val(c.need)].filter(Boolean).join('\n');
    el('campaignInternal').value = val(c.project);
    el('displayBrand').value = c.brand || cleanBrandName(c.project) || window.Brands.active().name;
    el('goal').value = val(c.objective);
    askTheme = !('theme' in c); themeNote = ''; theme = c.theme || null; otherBrand = Boolean(c.brand) && !window.Themes.isActive(c.brand);
    el('customer').value = otherBrand ? '' : window.Brands.active().audience || '';
    variations = []; brief = null; briefOf = ''; refs = []; refLook = ''; works = []; sel = 0;
    linked = c.calId ? { id: c.calId, title: c.title } : null;
    linkedDate = c.date || ''; linkedFormat = c.format || 'Static'; calLabel();
    $('[data-brief]').hidden = true; $('[data-grid]').innerHTML = ''; drawTheme(); refresh();
    window.Brands.toolsTouched = true;
  }
  if (onPage) window.openMockup = (c) => { if (working) { window.goTo('mockup'); return say('กำลังออกแบบงานก่อนหน้าอยู่ รอให้เสร็จก่อน'); } fill(c); window.goTo('mockup'); $('[data-make]').click(); };

  $('[data-audit-mk]').onclick = async (e) => {
    const out = $('[data-audit-mk-out]');
    const copy = cur()?.copy || { head: f('headline') || f('product'), sub: f('sub'), points: f('benefits'), number: f('price'), cta: f('cta') };
    if (!copy.head && !copy.points && !f('need')) return say('ใส่พาดหัวหรือรายละเอียดก่อน');
    e.target.disabled = true;
    say('กำลังตรวจคำผิดและตัวเลข');
    try {
      const res = await window.studioAI({ step: 'audit', ...brandBody(), campaignInternal: f('campaignInternal'), goal: f('goal'), type: 'Static', headline: copy.head, sub: copy.sub, benefits: copy.points, need: f('need') || f('content'), price: copy.number, cta: copy.cta });
      const scoreColor = res.hook_score >= 8 ? '#059669' : res.hook_score >= 6 ? '#d97706' : '#dc2626';
      const bd = res.score_breakdown || {};
      out.hidden = false;
      out.innerHTML = `<div class="card p-4" style="font-size:14px;margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <b>${res.proofread_ok ? '✅ ไม่พบคำผิดร้ายแรง' : '⚠️ พบจุดควรแก้คำ/ข้อมูล'} — ${esc(res.proofread_summary)}</b>
          <span style="padding:4px 10px;border-radius:999px;background:${scoreColor};color:#fff;font-weight:700">Scroll-Stop ${res.hook_score}/10</span>
        </div>
        <div style="margin:6px 0;color:#334155">${esc(res.hook_verdict)} · อยากรู้ ${bd.curiosity ?? '-'}/10 · ชัดเจน ${bd.clarity ?? '-'}/10 · ประโยชน์ ${bd.benefit ?? '-'}/10 · หยุดนิ้ว ${bd.thumb_stop ?? '-'}/10</div>
        ${(res.spelling_issues || []).length ? `<div style="margin-top:6px"><b>จุดคำผิด/ภาษา:</b><ul style="margin:4px 0 0 18px">${res.spelling_issues.map((x) => `<li><code>${esc(x.found)}</code> → <b>${esc(x.fix)}</b> (${esc(x.reason)})</li>`).join('')}</ul></div>` : ''}
        ${(res.fact_warnings || []).length ? `<div style="margin-top:6px;color:#b45309"><b>คำเตือนตัวเลข/รหัสภายใน:</b><ul style="margin:4px 0 0 18px">${res.fact_warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
        ${(res.improvements || []).length ? `<div style="margin-top:6px"><b>คำแนะนำปรับแก้:</b><ul style="margin:4px 0 0 18px">${res.improvements.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
        ${(res.better_headlines || []).length ? `<div style="margin-top:8px"><b>กดเพื่อแทนที่พาดหัวทันที:</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${res.better_headlines.map((h) => `<button type="button" data-use-hl="${esc(h)}" style="padding:5px 9px;border:1px solid var(--brand);border-radius:8px;background:#fff;color:var(--brand);cursor:pointer;font-size:13px">ใช้: ${esc(h)}</button>`).join('')}</div></div>` : ''}
      </div>`;
      out.querySelectorAll('[data-use-hl]').forEach((b) => { b.onclick = () => { el('headline').value = b.dataset.useHl; typed.add('headline'); if (cur()) { cur().copy.head = b.dataset.useHl; refresh(); } say('เปลี่ยนพาดหัวแล้ว'); }; });
      say('');
    } catch (err) { say(err.message || 'ตรวจไม่สำเร็จ ลองใหม่อีกครั้ง'); }
    e.target.disabled = false;
  };

  // ---------- ให้โหมดอัตโนมัติเรียกใช้
  const FIELDS = ['content', 'ratio', 'varCount', 'concept', 'product', 'headline', 'sub', 'price', 'benefits', 'need', 'cta', 'displayBrand', 'customer', 'goal', 'extra', 'campaignInternal', 'canvaUrl'];
  const snapshot = () => ({ kind: 'image', fields: Object.fromEntries(FIELDS.map((n) => [n, el(n).value])), typed: [...typed], variations, sel, brief, briefOf, refs, refLook, works, linked, linkedDate, linkedFormat, theme, otherBrand });
  function load(s) {
    FIELDS.forEach((n) => { el(n).value = s.fields[n] || ''; });
    typed.clear(); s.typed.forEach((n) => typed.add(n));
    ({ variations, brief, briefOf, refs, refLook, works = [], linked, linkedDate, linkedFormat, theme = null, otherBrand = false } = s);
    sel = s.sel;
  }
  return {
    async auto(c, { ratio, count, lock, board, extra = '', label = true, review: check = true }, tell, half) {
      onSay = tell;
      await brandReady;
      $('[data-review]').checked = check;
      if (half) { load(half); await getReady(variations); await shootAll(); await review(); return { ...snapshot(), note: '' }; }
      fill(c);
      el('ratio').value = ratio; el('varCount').value = String(count); $('[data-lock]').checked = lock; $('[data-ai-label]').checked = label; el('extra').value = extra;
      say('กำลังวิเคราะห์เนื้อหาและกลุ่มลูกค้า');
      await analyse();
      say('กำลังหาภาพอ้างอิง');
      const note = await findRefs({ board, words: 1 }); // งานละคำค้นเดียว ไฟล์ใหญ่จะได้ไม่กินโควตาหมด
      say('กำลังคิดแนวออกแบบ');
      await design();
      return { ...snapshot(), note: [note, variations.some((v) => v.smudge) && 'บางภาพอาจมีตัวหนังสือปน ลองกดสร้างภาพใหม่'].filter(Boolean).join(' ') };
    },
    layered: async (s, i, title) => { await brandReady; await getReady(s.variations); return layered(s.variations[i], s.fields.ratio, title); },
    open(s, i = s.sel) {
      if (working) { window.goTo('mockup'); return say('กำลังออกแบบงานก่อนหน้าอยู่ รอให้เสร็จก่อน'); }
      load(s);
      sel = i; s.sel = i;
      calLabel(); syncCanva();
      $('[data-brief]').hidden = false; $('[data-insight]').textContent = brief?.insight || '';
      $('[data-ai-label]').checked = variations.every((v) => v.ai);
      askTheme = !s.theme; themeNote = '';
      drawPlan();
      say('');
      drawUsed(); drawTheme();
      window.Brands.toolsTouched = true;
      window.goTo('mockup');
      getReady(variations).then(() => { drawGrid(); refresh(); if (box.isConnected) $('[data-editor]').scrollIntoView(); });
    },
    pages: async (s) => { await brandReady; await getReady(s.variations); return s.variations.map((v) => compose(v, s.fields.ratio)); }
  };
};
window.Mockup = window.createMockup(true);
