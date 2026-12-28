// Mockup Studio v2: UI 2 คอลัมน์แบ่งแท็บอ่านง่าย ไม่รก
// รวม: Brand Kit, Element Selector, Token Tracker, กันสร้างรูปรอเอง, Art Director 3 แบบ,
// แก้เฉพาะรูปที่เลือก (Image-to-Image), Facebook Feed Preview, Canva (ทดลอง), Canvas ลากวาง, Export PNG/PPTX/PDF
(() => {
  const S = {
    input: 'width:100%;box-sizing:border-box;padding:8px 10px;font-size:14px;border:1px solid var(--line-strong);border-radius:8px;font-family:inherit;background:#fff;color:var(--ink)',
    label: 'display:grid;gap:4px;font-size:14px;font-weight:600;color:var(--ink)',
    btn: 'padding:9px 14px;font-size:14px;border:1px solid var(--brand);border-radius:8px;background:var(--brand);color:#fff;cursor:pointer;font-weight:600',
    btnGhost: 'padding:8px 12px;font-size:14px;border:1px solid var(--line-strong);border-radius:8px;background:#fff;color:var(--brand);cursor:pointer;font-weight:600',
    btnCanva: 'padding:9px 14px;font-size:14px;border:1px solid var(--brand);border-radius:8px;background:var(--brand);color:#fff;cursor:pointer;font-weight:600'
  };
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
  const ELEMENTS = [
    'หมุดแผนที่ 3D',
    'มือถือโชว์แผนที่นำทาง',
    'เส้นประทองนำสายตา',
    'กรอบภาพถ่ายจริงซ้อนมิติ',
    'การ์ดคูปองโปรโมชัน',
    'แถบกระจกโปร่งแสง + ไอคอน',
    'ริบบิ้นผ้าไหม',
    'แสงฟุ้ง / โบเก้ทอง',
    'ละอองทอง / คอนเฟตตี',
    'มือคนถือ/เปิดกล่องสินค้า'
  ];

  const HISTORY_KEY = 'studio_mockup_recent_styles_v1';
  const TOKEN_KEY = 'studio_mockup_token_usage_v1';

  const getHistory = () => { try { return JSON.parse(localStorage.getItem(window.brandKey(HISTORY_KEY)) || '[]'); } catch { return []; } };
  const pushHistory = (entry) => {
    const next = [...getHistory(), { layout_type: entry.layout_type, color_palette: entry.color_palette, visual_hook: entry.visual_hook }].slice(-5);
    try { localStorage.setItem(window.brandKey(HISTORY_KEY), JSON.stringify(next)); } catch {}
  };
  const getUsage = () => { try { return JSON.parse(localStorage.getItem(TOKEN_KEY) || '{"calls":0,"images":0,"estThb":0}'); } catch { return { calls: 0, images: 0, estThb: 0 }; } };
  const addUsage = ({ calls = 0, images = 0, estThb = 0 }) => {
    const u = getUsage();
    const next = { calls: u.calls + calls, images: u.images + images, estThb: Number((u.estThb + estThb).toFixed(2)) };
    try { localStorage.setItem(TOKEN_KEY, JSON.stringify(next)); } catch {}
    return next;
  };
  const resetUsage = () => { try { localStorage.setItem(TOKEN_KEY, '{"calls":0,"images":0,"estThb":0}'); } catch {} };

  const cleanBrandName = (raw) => String(raw || '')
    .replace(/\.(pptx|pdf|csv|txt|md)$/i, '')
    .replace(/\s*-\s*communication.*$/i, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\b20\d{2}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const rgba = (hex, a) => {
    const h = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#111111';
    return `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;
  };

  // Inject clean scoped CSS once
  if (!document.getElementById('mk-style')) {
    const st = document.createElement('style');
    st.id = 'mk-style';
    st.textContent = `
      .mk-shell{display:grid;grid-template-columns:360px minmax(0,1fr);gap:16px;align-items:start}
      @media(max-width:1180px){.mk-shell{grid-template-columns:minmax(0,1fr)}}
      .mk-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:var(--ground);padding:4px;border-radius:8px;margin-bottom:14px}
      .mk-tab{border:0;background:transparent;padding:8px 4px;border-radius:6px;font:inherit;font-size:14px;font-weight:600;color:var(--muted);cursor:pointer}
      .mk-tab.active{background:#fff;color:var(--brand)}
      .mk-panel{display:none;gap:10px}
      .mk-panel.active{display:grid}
      .mk-card{border-radius:10px;padding:16px;background:#fff}
      .mk-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:8px;align-items:center}
      @media(max-width:760px){.mk-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.mk-row>input{grid-column:1/-1}}
      .mk-chip{padding:6px 11px;border-radius:18px;border:1px solid var(--line-strong);background:#fff;color:var(--ink);cursor:pointer;font-size:13px}
      .mk-chip.on{border-color:var(--brand);background:var(--brand);color:#fff}
      .mk-fb{max-width:440px;margin:0 auto;border:1px solid #d1d5db;border-radius:10px;background:#fff;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.08)}
    `;
    document.head.appendChild(st);
  }

  const box = document.createElement('div');
  const input = (n, label, ph) => `<label style="${S.label}"><span>${label}</span><input data-f="${n}" placeholder="${ph}" style="${S.input}"></label>`;
  const select = (n, label, list) => `<label style="${S.label}"><span>${label}</span><select data-f="${n}" style="${S.input}">${list.map((v) => `<option>${v}</option>`).join('')}</select></label>`;

  box.innerHTML = `
    <div style="display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap">
      <span data-usage style="font-size:14px;color:var(--muted)"></span>
      <button type="button" data-reset-usage style="${S.btnGhost}">รีเซ็ตตัวนับ</button>
    </div>

    <div class="mk-shell">
      <!-- ฝั่งซ้าย: แท็บตั้งค่า -->
      <aside class="mk-card">
        <div class="mk-tabs">
          <button type="button" class="mk-tab active" data-tab="brief">ข้อมูลงาน</button>
          <button type="button" class="mk-tab" data-tab="style">สไตล์</button>
          <button type="button" class="mk-tab" data-tab="refs">ภาพอ้างอิง</button>
        </div>

        <!-- Tab 1: ข้อมูลงาน -->
        <div class="mk-panel active" data-panel="brief">
          ${input('product', 'หัวข้อ / สินค้า *', 'เช่น โปรใหม่ต้อนรับต้นปี ขายฝากทอง คุ้ม 3 ต่อ')}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${input('displayBrand', 'แบรนด์ที่แสดงบนรูป', 'เช่น bling')}
            ${input('campaignInternal', 'ชื่อแคมเปญภายใน (ไม่ขึ้นรูป)', 'เช่น bling (JAN) 2026')}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${input('goal', 'วัตถุประสงค์', 'Awareness / Conversion')}
            ${input('price', 'ราคา (ถ้ามี)', '')}
          </div>
          ${input('customer', 'กลุ่มลูกค้า', 'เช่น คนขอนแก่น วัยทำงาน')}
          <label style="${S.label}"><span>รายละเอียด / เนื้อหาโพสต์</span><textarea data-f="need" rows="2" placeholder="อธิบายสั้น ๆ เกี่ยวกับโพสต์นี้" style="${S.input}"></textarea></label>
          <label style="${S.label}"><span>จุดเด่น / สิทธิประโยชน์บนรูป (1 บรรทัด = 1 ข้อ)</span><textarea data-f="benefits" rows="3" placeholder="ดอกเบี้ยเริ่มต้น 0.8%&#10;ตั๋วนาน 2 เดือน&#10;ได้คะแนนสะสมเพิ่ม" style="${S.input}"></textarea></label>
          ${input('cta', 'ปุ่ม CTA (เว้นว่างถ้าไม่ต้องการปุ่ม)', 'เช่น ทักแชตประเมินฟรี')}

          <div style="padding:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;display:grid;gap:6px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <b style="font-size:13px">โลโก้และรูป</b>
              <span style="display:flex;gap:4px">
                <button type="button" data-save-kit style="${S.btnGhost}">บันทึกเข้าแบรนด์</button>
                <button type="button" data-load-kit style="${S.btnGhost}">ใช้ค่าของแบรนด์</button>
              </span>
            </div>
            <label style="font-size:13px">โลโก้ <input type="file" accept="image/png,image/jpeg" data-file="logo"></label>
            <label style="font-size:13px">รูปสินค้าจริง <input type="file" accept="image/png,image/jpeg" data-file="product" multiple></label>
            <label style="font-size:13px">พื้นหลังเอง <input type="file" accept="image/png,image/jpeg" data-file="bg"></label>
          </div>
        </div>

        <!-- Tab 2: สไตล์ & ลูกเล่น -->
        <div class="mk-panel" data-panel="style">
          ${select('concept', 'สไตล์ / Concept', Object.keys(STYLES))}
          ${select('layout', 'โครงสร้าง / Layout', LAYOUTS)}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${select('ratio', 'สัดส่วนภาพ', Object.keys(RATIOS))}
            <label style="${S.label}"><span>ผู้ให้บริการสร้างภาพ</span>
              <select data-f="provider" style="${S.input}">
                <option value="cloudflare">Cloudflare (ฟรี/ประหยัด)</option>
              </select>
            </label>
          </div>
          <label style="${S.label}">
            <span style="display:flex;justify-content:space-between;align-items:center">
              <span>🔒 โหมดการสร้าง (ล็อก Hybrid ไว้กันไทยเพี้ยน)</span>
              <label style="font-weight:400;font-size:13px;cursor:pointer"><input type="checkbox" data-unlock-mode> ปลดล็อก</label>
            </span>
            <select data-f="genMode" disabled style="${S.input};background:#f1f5f9">
              <option value="clean2step" selected>🔒 Hybrid: ภาพ/Element AI (ไร้ตัวหนังสือ) + เลเยอร์ข้อความย้ายจัดเรียงได้ (ไทยคม 100%)</option>
            </select>
          </label>
          <div style="display:flex;gap:10px;align-items:center;font-size:13px">
            <span>สีหลัก:</span>
            <input type="color" data-c="0" title="พื้นหลัง">
            <input type="color" data-c="1" title="สีเน้น">
            <input type="color" data-c="2" title="ตัวอักษร">
          </div>
          <div>
            <b style="display:block;font-size:13px;margin-bottom:5px">Element / ลูกเล่นในภาพ</b>
            <div data-elements style="display:flex;flex-wrap:wrap;gap:5px"></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <label style="${S.label}"><span>ฟอนต์ Canvas</span><select data-f="fontFace" style="${S.input}"><option value="Prompt">Prompt</option><option value="Kanit">Kanit</option><option value="IBM Plex Sans Thai">IBM Plex Sans Thai</option><option value="Noto Sans Thai">Noto Sans Thai</option><option value="Anuphan">Anuphan</option></select></label>
            <label style="${S.label}"><span>เอฟเฟกต์ Canvas</span><select data-f="textEffect" style="${S.input}"><option value="shadow">เงา (Drop Shadow)</option><option value="stroke">ขอบตัดสี</option><option value="gradient">ไล่สีทอง</option><option value="glow">เรืองแสง</option><option value="none">ไม่มี</option></select></label>
          </div>
          <label style="font-size:13px">อัปโหลดฟอนต์เอง (.ttf/.otf/.woff2) <input type="file" accept=".ttf,.otf,.woff2" data-custom-font></label>
          <div data-fonts style="font-size:13px;color:#334155"></div>
        </div>

        <!-- Tab 3: ค้นหา Reference -->
        <div class="mk-panel" data-panel="refs">
          <div style="display:grid;grid-template-columns:1fr auto;gap:6px">
            <input data-f="query" placeholder="คำค้นอังกฤษ เช่น gold bar close up" style="${S.input}">
            <button type="button" data-search style="${S.btn}">ค้นหา</button>
          </div>
          <label style="font-size:13px">อัปโหลด Reference ของคุณ <input type="file" accept="image/png,image/jpeg" data-file="ref" multiple></label>
          <div data-mine></div>
          <div data-web style="font-size:13px;color:#475569"></div>
          <details style="font-size:13px"><summary>ลิงก์ค้นหาภายนอก (Google / Pinterest / Behance)</summary><div data-refs>กดค้นหาหรือสร้าง Mockup ก่อน</div></details>
        </div>
      </aside>

      <!-- ฝั่งขวา: พื้นที่ทำงานหลัก -->
      <main style="display:grid;gap:12px">
        <!-- โหมดหลักแนะนำ: Claude + Canva (ฟรี ฟอนต์ไทยคม แก้เลเยอร์ได้จริง) -->
        <div class="mk-card" style="display:grid;gap:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <h2 class="panel-title">ออกแบบใน Canva ผ่าน Claude</h2>
              <small style="display:block;color:#475569">รวมข้อมูลทั้งหมดเป็นคำสั่งเดียว ส่งให้ Claude สร้างใน Canva (ไทยคม 100% แก้เลเยอร์ได้)</small>
            </div>
            <button type="button" data-toggle-aside style="${S.btnGhost}">ซ่อน/แสดง ข้อมูลงาน</button>
          </div>
          <input data-f="claudeExtra" placeholder="ข้อมูลปรับแก้เพิ่มเติม (ถ้ามี) เช่น เอาปุ่ม CTA ออก, โทนสีเขียวมรกต, ขยายตัวเลข 0.8%" style="${S.input}">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            <button type="button" data-claude-auto style="${S.btn}">สร้างใน Claude อัตโนมัติ</button>
            <button type="button" data-claude-copy style="${S.btnGhost}">คัดลอกคำสั่งส่ง Claude</button>
            <a href="https://claude.ai/new" target="_blank" rel="noopener" style="${S.btnGhost};text-decoration:none;display:inline-flex;align-items:center">เปิด Claude</a>
            <button type="button" data-claude-edit-copy style="${S.btnGhost}">คัดลอกคำสั่งแก้ไขสั้นๆ</button>
            <button type="button" data-audit-mk style="${S.btnGhost}">ตรวจคำผิด & คะแนน</button>
          </div>
          <details style="font-size:13px;color:#334155">
            <summary style="cursor:pointer;font-weight:600">ดู / คัดลอก Prompt ที่สร้าง (ซ่อนไว้กันรก)</summary>
            <textarea readonly rows="7" data-claude-preview style="${S.input};margin-top:6px;font-family:monospace;font-size:13px;background:#fff"></textarea>
          </details>
          <div class="mk-row" style="padding-top:12px;border-top:1px solid var(--line)">
            <input data-f="canvaUrl" placeholder="วางลิงก์งาน Canva ที่สร้างเสร็จแล้ว เพื่อพรีวิวหรือกดเปิดดูจากเว็บนี้" style="${S.input}">
            <button type="button" data-canva-save style="${S.btnGhost}">บันทึกลิงก์</button>
            <button type="button" data-canva-embed-btn style="${S.btnGhost}">พรีวิวในเว็บ</button>
            <a data-canva-open href="https://www.canva.com/" target="_blank" rel="noopener" style="${S.btnGhost};text-decoration:none;display:inline-flex;align-items:center">เปิดดูใน Canva</a>
          </div>
          <div data-canva-embed-wrap hidden style="border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;background:#fff">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:#f8fafc;border-bottom:1px solid #e2e8f0;font-size:13px">
              <b>พรีวิวงาน Canva ในเว็บ</b>
              <button type="button" data-canva-embed-close style="border:0;background:transparent;cursor:pointer;font-weight:600;color:#64748b">ซ่อน</button>
            </div>
            <iframe data-canva-iframe loading="lazy" allowfullscreen style="width:100%;height:420px;border:0;display:block"></iframe>
          </div>
        </div>
        <div class="mk-card" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <label style="font-size:13px;font-weight:600">จำนวน:
              <select data-f="varCount" style="padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px">
                <option value="1">1 แบบ</option>
                <option value="2">2 แบบ</option>
                <option value="3" selected>3 แบบ</option>
              </select>
            </label>
            <button type="button" data-make style="${S.btn}">สร้าง Mockup</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" data-toggle-canvas style="${S.btnGhost}">Canvas ลากวาง</button>
            <button type="button" data-toggle-fb style="${S.btnGhost}">พรีวิวฟีด FB</button>
            <button type="button" data-canva style="${S.btnGhost}">แต่งใน Canva (ทดลอง)</button>
          </div>
        </div>

        <p role="status" data-status style="margin:0;font-size:14px;font-weight:600;color:var(--brand);min-height:18px"></p>
        <div data-audit-mk-out hidden></div>

        <div data-grid style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">
          <div class="mk-card" style="text-align:center;color:#94a3b8;padding:36px 12px">กรอกข้อมูลทางซ้ายแล้วกด <b>"สร้าง Mockup"</b><br><small>ระบบจะไม่สร้างภาพอัตโนมัติเพื่อประหยัด Token</small></div>
        </div>

        <!-- คำสั่งแก้ไขเฉพาะรูป (Image-to-Image) หรือออกแบบใหม่ -->
        <div class="mk-card mk-row">
          <input data-f="edit" placeholder="สั่งแก้รูปที่เลือก เช่น เอาปุ่ม CTA ออก, เปลี่ยนพื้นหลังเป็นเขียวมรกต, ขยายตัวเลข 0.8%" style="${S.input}">
          <button type="button" data-edit-one style="${S.btnGhost}">แก้เฉพาะรูปนี้</button>
          <button type="button" data-fix style="${S.btn}">ออกแบบใหม่ทั้งหมด</button>
        </div>

        <!-- พรีวิวจำลองฟีด Facebook -->
        <div data-fb-wrap hidden class="mk-card" style="background:#f0f2f5">
          <div class="mk-fb">
            <div style="display:flex;gap:8px;align-items:center;padding:10px 12px">
              <div style="width:36px;height:36px;border-radius:50%;background:#111;color:#d4af37;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px" data-fb-avatar>B</div>
              <div><div style="font-weight:700;font-size:13px" data-fb-name>ชื่อแบรนด์</div><div style="font-size:13px;color:#65676b">เมื่อสักครู่ · สาธารณะ</div></div>
            </div>
            <div style="padding:0 12px 8px;font-size:13px;color:#1c1e21" data-fb-cap>ข้อความโพสต์</div>
            <img data-fb-img style="width:100%;display:block;background:#e5e7eb">
            <div style="display:flex;justify-content:space-around;padding:8px;border-top:1px solid #e4e6eb;font-size:13px;color:#65676b;font-weight:600">
              <span>ถูกใจ</span><span>แสดงความคิดเห็น</span><span>แชร์</span>
            </div>
          </div>
        </div>

        <!-- Canvas ลากวางแก้ไขเอง -->
        <div data-canvas-wrap hidden class="mk-card">
          <small style="color:#64748b;display:block;margin-bottom:6px">ลากข้อความหรือรูปบน Canvas เพื่อปรับตำแหน่งเองได้</small>
          <canvas width="1080" height="1080" style="max-width:100%;max-height:65vh;margin:auto;display:block;border:1px solid #cbd5e1;border-radius:8px;touch-action:none"></canvas>
        </div>

        <!-- Export Bar -->
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
          <button type="button" data-cal style="${S.btnGhost}">เพิ่มลงปฏิทิน</button>
          <button type="button" data-download style="${S.btnGhost}">ดาวน์โหลด PNG</button>
          <button type="button" data-pptx style="${S.btn}">Export PPTX</button>
          <button type="button" data-pdf style="${S.btn}">Export PDF</button>
        </div>
      </main>
    </div>`;

  window.mountTool('mockup', box);
  const $ = (q) => box.querySelector(q);
  const f = (n) => $(`[data-f="${n}"]`)?.value || '';
  const say = (t) => { $('[data-status]').textContent = t; };
  const canvas = $('canvas');
  const g = canvas.getContext('2d');
  const files = {};
  let colors = [...STYLES['Auto (ให้ AI เลือกสไตล์ที่เหมาะที่สุด)']], items = [], drag;
  let variations = [], selectedIdx = 0, aiImage, activeImageDataUrl = '', customFontName = '';
  const selectedElements = new Set();

  // Tabs
  box.querySelectorAll('.mk-tab').forEach((tab) => {
    tab.onclick = () => {
      box.querySelectorAll('.mk-tab').forEach((t) => t.classList.toggle('active', t === tab));
      box.querySelectorAll('.mk-panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === tab.dataset.tab));
    };
  });

  const syncColors = () => colors.forEach((c, i) => { $(`[data-c="${i}"]`).value = c; });
  syncColors();

  const renderUsage = () => {
    const u = getUsage();
    $('[data-usage]').textContent = `ใช้ไปแล้ว ${u.images} ภาพ และให้ AI ออกแบบ ${u.calls} ครั้ง (ประมาณ ${u.estThb} บาท)`;
  };
  const renderElementChips = () => {
    const wrap = $('[data-elements]');
    wrap.innerHTML = ELEMENTS.map((name) => `<button type="button" class="mk-chip ${selectedElements.has(name) ? 'on' : ''}" data-el-chip="${esc(name)}">${esc(name)}</button>`).join('');
    wrap.querySelectorAll('[data-el-chip]').forEach((b) => {
      b.onclick = () => {
        const name = b.dataset.elChip;
        if (selectedElements.has(name)) selectedElements.delete(name);
        else selectedElements.add(name);
        renderElementChips();
      };
    });
  };
  renderUsage();
  renderElementChips();

  $('[data-reset-usage]').onclick = () => { resetUsage(); renderUsage(); say('รีเซ็ตตัวนับการใช้งานแล้ว'); };

  $('[data-toggle-canvas]').onclick = () => {
    const w = $('[data-canvas-wrap]');
    w.hidden = !w.hidden;
    if (!w.hidden) draw();
  };
  $('[data-toggle-fb]').onclick = () => {
    const w = $('[data-fb-wrap]');
    w.hidden = !w.hidden;
    if (!w.hidden) updateFbPreview();
  };

  function updateFbPreview() {
    const brand = cleanBrandName(f('displayBrand')) || 'ชื่อแบรนด์';
    $('[data-fb-name]').textContent = brand;
    $('[data-fb-avatar]').textContent = brand.slice(0, 2).toUpperCase();
    $('[data-fb-cap]').textContent = f('product') || 'ตัวอย่างข้อความโพสต์';
    const src = currentExportDataUrl();
    if (src) $('[data-fb-img]').src = src;
  }

  // Brand Kit save/load
  $('[data-save-kit]').onclick = () => {
    const patch = { colors: [...colors], fontFace: f('fontFace').startsWith('UserFont_') ? window.Brands.active().fontFace : f('fontFace') };
    if (files.logo?.[0]) {
      const im = files.logo[0], k = Math.min(1, 400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      patch.logo = c.toDataURL('image/png');
    }
    say(window.Brands.save(patch) ? `บันทึกโลโก้ สี และฟอนต์ให้แบรนด์ ${window.Brands.active().name} แล้ว` : 'บันทึกไม่ได้ เพราะพื้นที่เก็บในเบราว์เซอร์เต็ม');
  };
  const applyBrand = async () => {
    const b = window.Brands.active();
    $('[data-f="displayBrand"]').value = b.name;
    if (b.audience) $('[data-f="customer"]').value = b.audience;
    if (b.colors?.length === 3) { colors = [...b.colors]; syncColors(); }
    if (b.fontFace) $('[data-f="fontFace"]').value = b.fontFace;
    files.logo = [];
    if (b.logo) {
      const im = await new Promise((ok, fail) => { const x = new Image(); x.onload = () => ok(x); x.onerror = fail; x.src = b.logo; }).catch(() => null);
      if (im) files.logo = [im];
    }
    draw();
  };
  $('[data-load-kit]').onclick = async () => { await applyBrand(); say(`ใช้ข้อมูลของแบรนด์ ${window.Brands.active().name} แล้ว`); };
  applyBrand();
  window.addEventListener('brandsaved', applyBrand);

  $('[data-f="concept"]').onchange = () => { colors = [...STYLES[f('concept')]]; syncColors(); draw(); };
  $('[data-f="fontFace"]').onchange = () => draw();
  $('[data-f="textEffect"]').onchange = () => draw();
  box.querySelectorAll('[data-c]').forEach((el) => { el.oninput = () => { colors[el.dataset.c] = el.value; draw(); }; });

  $('[data-custom-font]').onchange = async (e) => {
    const fileObj = e.target.files?.[0];
    if (!fileObj) return;
    try {
      const name = 'UserFont_' + Date.now();
      const ff = new FontFace(name, await fileObj.arrayBuffer());
      await ff.load();
      document.fonts.add(ff);
      customFontName = name;
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = `ฟอนต์เอง: ${fileObj.name}`;
      $('[data-f="fontFace"]').appendChild(opt);
      $('[data-f="fontFace"]').value = name;
      say(`โหลดฟอนต์ ${fileObj.name} แล้ว`);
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

  const thumb = (src, link, checked) => `<label style="display:inline-block;margin:4px;text-align:center"><img src="${src}" ${link ? 'crossorigin="anonymous"' : ''} data-pic style="width:96px;height:96px;object-fit:cover;border-radius:8px;display:block"><input type="checkbox" data-use ${checked ? 'checked' : ''}> ใช้${link ? ` <a href="${link}" target="_blank" rel="noopener">ที่มา</a>` : ''}</label>`;

  const renderFontLinks = (fonts = []) => {
    if (!fonts.length) { $('[data-fonts]').innerHTML = ''; return; }
    $('[data-fonts]').innerHTML = `<b>ฟอนต์แนะนำ (Google):</b> ` + fonts.map((name) => `<a href="https://www.google.com/search?q=${encodeURIComponent(name + ' font download')}" target="_blank" rel="noopener" style="display:inline-block;margin:2px;padding:2px 7px;border:1px solid #cbd5e1;border-radius:12px;text-decoration:none;color:#334155">${esc(name)}</a>`).join('');
  };

  $('[data-search]').onclick = async () => {
    const area = $('[data-web]');
    if (!f('query').trim() && !f('product').trim()) return say('กรุณาใส่ชื่อสินค้าหรือคำค้นก่อน');
    area.textContent = 'กำลังค้นหา...';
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
      const cards = mixed.slice(0, 12).map((p) => `<span style="display:inline-block">${thumb(p.src, p.url)}<small style="display:block;font-size:10px">${esc(p.by).slice(0, 20)}</small></span>`);
      area.innerHTML = cards.length
        ? cards.join('')
        : `ไม่พบภาพจาก API — <a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(f('query') || f('product'))}" target="_blank" rel="noopener">เปิด Google Images</a>`;
    } catch (e) {
      area.innerHTML = `${esc(e.message)} — <a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(f('query') || f('product'))}" target="_blank" rel="noopener">เปิด Google Images</a>`;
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

  const refNote = (refs, mode) => !refs.length ? '' : mode === 'clean2step'
    ? ' Follow the composition and layout of the attached reference images. Do not copy any text or logo.'
    : ' Follow the layout of the attached reference images closely, but use only the text requested above. Do not copy their words or logos.';

  async function callImageAPI(promptText, session, refImages = []) {
    const provider = 'cloudflare';
    // ภาพอ้างอิงต้องเล็กกว่า 512px
    refImages = await Promise.all((refImages || []).slice(0, 4).map(async (d) => {
      const im = new Image(); im.src = String(d).startsWith('data:') ? d : `data:image/jpeg;base64,${d}`; await im.decode();
      const k = Math.min(1, 511 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.85).split(',')[1];
    }));
    const makeReq = () => fetch('/api/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ prompt: promptText, provider, aspect_ratio: f('ratio') || '1:1', refs: refImages })
    });
    let r = await makeReq();
    for (const wait of [2500, 6000]) {
      if (r.status !== 429 && r.status !== 503) break;
      await new Promise((ok) => setTimeout(ok, wait));
      r = await makeReq();
    }
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(out.error || `สร้างรูปไม่สำเร็จ (${r.status})`);
    return out;
  }

  function renderGrid() {
    const grid = $('[data-grid]');
    if (!variations.length) return;
    grid.innerHTML = variations.map((v, i) => `
      <div class="mk-card" style="border:${i === selectedIdx ? '2.5px solid var(--brand)' : '1px solid #e2e8f0'};background:${i === selectedIdx ? 'var(--brand-soft)' : '#fff'};display:grid;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px">
          <b>แบบที่ ${i + 1}: ${esc(v.style_name)}</b>
          ${i === selectedIdx ? '<span style="font-size:13px;background:var(--brand);color:#fff;padding:2px 7px;border-radius:10px">เลือกอยู่</span>' : ''}
        </div>
        <div style="aspect-ratio:1/1;background:#f1f5f9;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center">
          ${v.loading ? '<span style="color:#64748b;font-size:13px">กำลังสร้างภาพ...</span>' : v.error ? `<span style="color:#b91c1c;padding:8px;font-size:13px;text-align:center">${esc(v.error)}</span>` : v.image ? `<img src="${v.image}" style="width:100%;height:100%;object-fit:contain">` : ''}
        </div>
        <small style="color:#475569;font-size:13px"><b>${esc(v.layout_type)}</b> · ${esc(v.color_palette)}<br>${esc(v.why_it_stops_scroll)}</small>
        <div style="display:flex;flex-wrap:wrap;gap:4px">
          <button type="button" data-pick-var="${i}" style="${i === selectedIdx ? S.btn : S.btnGhost}" ${v.image ? '' : 'disabled'}>เลือกใช้</button>
          <button type="button" data-regen-var="${i}" style="${S.btnGhost}" ${v.loading ? 'disabled' : ''}>สร้างใหม่</button>
          <button type="button" data-dl-var="${i}" style="${S.btnGhost}" ${v.image ? '' : 'disabled'}>PNG</button>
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
          if (v.mode === 'clean2step') { $('[data-canvas-wrap]').hidden = false; buildCleanCanvas(v); }
          if (!$('[data-fb-wrap]').hidden) updateFbPreview();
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
        v.loading = true; v.error = ''; renderGrid();
        try {
          const session = (await window.sb.auth.getSession()).data.session;
          const elExtra = selectedElements.size ? ` Visual elements: ${[...selectedElements].join(', ')}.` : '';
          const p = (v.mode === 'clean2step' ? v.clean_bg_prompt : v.image_prompt) + elExtra;
          const refs = selectedRefs();
          const res = await callImageAPI(p + refNote(refs, v.mode), session, refs);
          v.image = res.image;
          addUsage({ images: 1, estThb: res.provider === 'gemini' ? 1.15 : 0 });
          renderUsage();
          if (idx === selectedIdx) activeImageDataUrl = v.image;
        } catch (err) { v.error = err.message; }
        v.loading = false; renderGrid();
      };
    });
  }

  // Canvas editing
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
      if (fx === 'shadow' || it.bold) { g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 12; g.shadowOffsetY = 5; }
      else if (fx === 'glow') { g.shadowColor = colors[1]; g.shadowBlur = 22; }
      if (fx === 'stroke' && !it.fill) { g.lineWidth = Math.max(4, it.size * 0.08); g.strokeStyle = colors[0]; g.strokeText(it.text, it.x + it.w / 2, it.y + it.h / 2, it.w); }
      if (fx === 'gradient' && it.bold && !it.fill) {
        const grad = g.createLinearGradient(it.x, it.y, it.x, it.y + it.h);
        grad.addColorStop(0, '#fff7d6'); grad.addColorStop(0.5, colors[1]); grad.addColorStop(1, '#b8860b');
        g.fillStyle = grad;
      } else g.fillStyle = it.color;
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
    let benefitLines = f('benefits').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 3);
    if (!benefitLines.length && f('need').trim()) benefitLines = f('need').split(/[\n|•]+/).map((s) => s.trim()).filter((s) => s.length > 3 && s.length <= 36).slice(0, 3);
    benefitLines.forEach((line, i) => {
      const gap = 18;
      const colW = (W - 120 - gap * (benefitLines.length - 1)) / benefitLines.length;
      const cardY = f('cta').trim() ? H * 0.785 : H * 0.83;
      text(line, 60 + i * (colW + gap), cardY, colW, 25, { bold: true, fill: rgba('#0d1016', 0.78), color: '#ffffff', h: 92 });
    });
    if (f('cta').trim()) text(f('cta').trim(), W * 0.29, H * 0.905, W * 0.42, 28, { bold: true, fill: colors[1], color: '#111111', h: 62 });
    draw();
  }

  // สร้าง 1–3 แบบผ่าน Art Director Layer
  const makeVariations = (button, isEdit) => async () => {
    if (!f('product').trim()) return say('กรุณาใส่หัวข้อ / สินค้าก่อน');
    if (!window.studioAI) return say('ยังโหลดระบบ AI ไม่เสร็จ');
    const mode = f('genMode') || 'clean2step';
    button.disabled = true;
    say('Art Director กำลังออกแบบสไตล์...');
    try {
      const ad = await window.studioAI({
        step: 'art_director',
        brand: cleanBrandName(f('displayBrand')) || cleanBrandName(f('campaignInternal')) || f('product'),
        displayBrand: cleanBrandName(f('displayBrand')) || cleanBrandName(f('campaignInternal')),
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
        elements: [...selectedElements],
        refs: selectedRefs()
      });
      addUsage({ calls: 1, estThb: 0.05 });
      renderUsage();
      if (!f('query').trim()) $('[data-f="query"]').value = ad.search_words || '';
      renderFontLinks(ad.font_suggestions || []);
      $('[data-refs]').innerHTML = window.refLinks((f('query') || f('product')).split(',')[0], f('product'));

      const maxCount = Math.max(1, Math.min(3, Number(f('varCount')) || 3));
      variations = (ad.variations || []).slice(0, maxCount).map((v) => ({ ...v, mode, loading: true, image: '', error: '' }));
      selectedIdx = 0;
      renderGrid();

      const session = (await window.sb.auth.getSession()).data.session;
      let done = 0;
      const total = variations.length;
      say(`กำลังสร้างภาพ 0/${total}...`);
      const elExtra = selectedElements.size ? ` Visual elements: ${[...selectedElements].join(', ')}.` : '';
      const queue = [...variations];
      await Promise.allSettled(Array.from({ length: Math.min(2, queue.length) }, async () => {
        while (queue.length) {
          const v = queue.shift();
          try {
            const p = (mode === 'clean2step' ? v.clean_bg_prompt : v.image_prompt) + elExtra;
            const refs = selectedRefs();
            const res = await callImageAPI(p + refNote(refs, mode), session, refs);
            v.image = res.image;
            addUsage({ images: 1, estThb: res.provider === 'gemini' ? 1.15 : 0 });
            renderUsage();
            pushHistory(v);
          } catch (err) { v.error = err.message; }
          v.loading = false; done++;
          say(done < total ? `กำลังสร้างภาพ ${done}/${total}...` : `สร้างครบ ${total} แบบแล้ว — กดเลือกรูปที่ชอบได้เลย`);
          renderGrid();
        }
      }));

      const firstOk = variations.findIndex((v) => v.image);
      if (firstOk >= 0) {
        selectedIdx = firstOk;
        const v = variations[firstOk];
        activeImageDataUrl = v.image;
        colors = [v.bg, v.accent, v.ink].map((c, idx) => (/^#[0-9a-f]{6}$/i.test(c) ? c : colors[idx]));
        syncColors();
        aiImage = await new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = v.image; });
        if (mode === 'clean2step') { $('[data-canvas-wrap]').hidden = false; buildCleanCanvas(v); }
        if (!$('[data-fb-wrap]').hidden) updateFbPreview();
        renderGrid();
      }
    } catch (e) { say(e.message); }
    button.disabled = false;
  };

  // แก้เฉพาะรูปที่เลือกด้วย Image-to-Image (ประหยัด Token กว่าเจนใหม่ 3 รูป)
  $('[data-edit-one]').onclick = async () => {
    const v = variations[selectedIdx];
    const editText = f('edit').trim();
    if (!v?.image) return say('กรุณาเลือกรูปที่ต้องการแก้ไขก่อน');
    if (!editText) return say('กรุณาพิมพ์คำสั่งแก้ไขในช่องก่อนกด');
    v.loading = true; v.error = ''; renderGrid();
    say('กำลังแก้เฉพาะรูปที่เลือก...');
    try {
      const session = (await window.sb.auth.getSession()).data.session;
      const res = await callImageAPI(`Edit this existing promotional image exactly as instructed: ${editText}. Keep all other elements, Thai text spelling, lighting, and brand identity intact.`, session, [v.image]);
      v.image = res.image;
      activeImageDataUrl = v.image;
      addUsage({ images: 1, estThb: res.provider === 'gemini' ? 1.15 : 0 });
      renderUsage();
      if (!$('[data-fb-wrap]').hidden) updateFbPreview();
      say('แก้รูปที่เลือกเรียบร้อย');
    } catch (e) { v.error = e.message; say(e.message); }
    v.loading = false; renderGrid();
  };

  $('[data-make]').onclick = makeVariations($('[data-make]'), false);
  $('[data-fix]').onclick = makeVariations($('[data-fix]'), true);

  // เปิดจากหน้า Import โดย "ไม่" สร้างรูปรอเอง (กันกิน Token)
  // งานในปฏิทินที่ Mockup นี้ทำให้ ถ้าเปลี่ยนหัวข้อจะถือเป็นงานใหม่
  let linked = null, linkedDate = '', linkedFormat = 'Static';
  const current = () => (linked && window.Calendar.get(linked.id) && linked.title === f('product').trim() ? linked.id : '');
  const calLabel = () => { $('[data-cal]').textContent = current() ? 'ส่งเข้ารอตรวจ' : 'เพิ่มลงปฏิทิน'; };
  $('[data-f="product"]').addEventListener('input', calLabel);
  $('[data-cal]').onclick = () => {
    const title = f('product').trim();
    if (!title) return say('กรุณาใส่หัวข้อก่อน');
    const link = /^https?:\/\//i.test(f('canvaUrl')) ? f('canvaUrl') : '';
    const id = current();
    if (id) {
      if (window.Calendar.update(id, { status: 'review', ...(link ? { link } : {}) })) say('เปลี่ยนสถานะเป็นรอตรวจแล้ว');
      return;
    }
    const r = window.Calendar.add({ title, date: linkedDate, format: linkedFormat, objective: f('goal'), need: [f('need'), f('benefits')].filter(Boolean).join('\n'), project: f('campaignInternal'), keywords: f('query'), link, status: 'in_progress' });
    if (!r) return;
    linked = { id: r.item.id, title };
    calLabel();
    say(r.added ? (r.item.date ? 'เพิ่มลงปฏิทินแล้ว' : 'เพิ่มลงปฏิทินแล้ว ยังไม่กำหนดวัน') : 'งานนี้อยู่ในปฏิทินแล้ว');
  };

  window.openMockup = (c) => {
    const set = (n, v) => { $(`[data-f="${n}"]`).value = v && v !== '-' ? v : ''; };
    set('product', c.title);
    set('campaignInternal', c.project);
    set('displayBrand', c.brand || cleanBrandName(c.project));
    set('goal', c.objective);
    set('need', c.need);
    set('benefits', '');
    set('cta', '');
    set('customer', window.Brands.active().audience);
    set('price', '');
    set('edit', '');
    set('query', c.keywords || '');
    $('[data-f="concept"]').value = Object.keys(STYLES)[0];
    $('[data-f="layout"]').value = LAYOUTS[0];
    $('[data-web]').innerHTML = '';
    $('[data-canvas-wrap]').hidden = true;
    $('[data-fb-wrap]').hidden = true;
    variations = []; items = []; activeImageDataUrl = '';
    linked = c.calId ? { id: c.calId, title: c.title } : null;
    linkedDate = c.date || ''; linkedFormat = c.format || 'Static'; calLabel();
    window.Brands.toolsTouched = true;
    $('[data-grid]').innerHTML = '<div class="mk-card" style="text-align:center;color:#94a3b8;padding:36px 12px">ดึงข้อมูลมาแล้ว — ตรวจแก้ทางซ้ายแล้วกด <b>"สร้าง Mockup"</b> เมื่อพร้อม</div>';
    window.goTo('mockup');
    say('พร้อมแล้ว — กด "สร้าง Mockup" เมื่อต้องการใช้งาน (ไม่สร้างรูปรอเอง)');
  };

  // Drag on Canvas
  const point = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
  canvas.onpointerdown = (e) => {
    const [x, y] = point(e);
    const it = [...items].reverse().find((i) => !i.fixed && x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h);
    if (it) { drag = { it, dx: x - it.x, dy: y - it.y }; canvas.setPointerCapture(e.pointerId); }
  };
  canvas.onpointermove = (e) => { if (!drag) return; const [x, y] = point(e); drag.it.x = x - drag.dx; drag.it.y = y - drag.dy; draw(); };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };

  const currentExportDataUrl = () => ($('[data-canvas-wrap]').hidden && activeImageDataUrl) ? activeImageDataUrl : canvas.toDataURL('image/png');

  $('[data-canva]').onclick = async () => {
    const dataUrl = currentExportDataUrl();
    if (dataUrl) { const a = document.createElement('a'); a.href = dataUrl; a.download = 'mockup-for-canva.png'; a.click(); }
    try { await navigator.clipboard.writeText(`แบรนด์: ${f('displayBrand')}\nหัวข้อ: ${f('product')}\nจุดเด่น: ${f('benefits')}\nสัดส่วน: ${f('ratio')}`); } catch {}
    window.open('https://www.canva.com/', '_blank', 'noopener');
    say('เปิด Canva (ทดลอง) พร้อมดาวน์โหลดภาพและคัดลอกบรีฟแล้ว');
  };

  $('[data-download]').onclick = () => {
    const dataUrl = currentExportDataUrl();
    if (!dataUrl) return say('ยังไม่มีภาพให้ดาวน์โหลด');
    const a = document.createElement('a'); a.href = dataUrl; a.download = 'mockup.png'; a.click();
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
        s.onload = ok; s.onerror = () => fail(new Error('โหลดตัวสร้าง PPTX ไม่ได้'));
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

  // Auto Proofreader & Fact-Checker + Hook & Scroll-Stop Scorer (ใช้ GEMINI_API_KEY เดิม)
  if ($('[data-audit-mk]')) {
    $('[data-audit-mk]').onclick = async () => {
      const btnAudit = $('[data-audit-mk]');
      const out = $('[data-audit-mk-out]');
      const brandVal = f('displayBrand') || f('brand') || 'แบรนด์';
      const headVal = f('product') || '';
      if (!headVal && !f('benefits') && !f('need')) {
        say('กรุณากรอกพาดหัวหรือรายละเอียดก่อนกดตรวจ');
        return;
      }
      btnAudit.disabled = true;
      say('กำลังตรวจคำผิด ตัวเลขโปร และให้คะแนนหยุดนิ้ว...');
      try {
        const res = await window.studioAI({
          step: 'audit',
          brand: brandVal,
          displayBrand: brandVal,
          campaignInternal: f('campaignInternal') || '',
          goal: f('goal') || '',
          type: 'Static/Album Mockup',
          headline: headVal,
          sub: f('sub') || '',
          benefits: f('benefits') || '',
          need: f('need') || '',
          price: f('price') || '',
          cta: f('cta') || ''
        });
        const scoreColor = res.hook_score >= 8 ? '#059669' : res.hook_score >= 6 ? '#d97706' : '#dc2626';
        const bd = res.score_breakdown || {};
        out.hidden = false;
        out.innerHTML = `<div class="mk-card" style="border-color:${scoreColor};background:#f8fafc;font-size:13px">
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
        out.querySelectorAll('[data-use-hl]').forEach((b) => {
          b.onclick = () => {
            const hlEl = $('[data-f="product"]');
            if (hlEl) { hlEl.value = b.dataset.useHl; say('เปลี่ยนพาดหัวเรียบร้อย กดตรวจซ้ำหรือสร้าง Mockup ได้เลย'); }
          };
        });
        say('');
      } catch (err) {
        say(err.message || 'ตรวจไม่สำเร็จ กรุณาลองใหม่');
      }
      btnAudit.disabled = false;
    };
  }

  // Claude + Canva Mode: รวมข้อมูลจากฟอร์มเป็นคำสั่งเดียว + ซ่อน/แสดงช่องข้อมูล + เก็บลิงก์ Canva ต่อโพสต์
  const CANVA_KEY = 'mcis_canva_links_v1';
  const getCanvaKey = () => `${(f('displayBrand') || f('brand') || 'default').trim()}|${(f('product') || 'post').trim()}`.toLowerCase().slice(0, 120);
  const loadCanvaMap = () => { try { return JSON.parse(localStorage.getItem(window.brandKey(CANVA_KEY)) || '{}'); } catch { return {}; } };
  const saveCanvaMap = (m) => { try { localStorage.setItem(window.brandKey(CANVA_KEY), JSON.stringify(m)); } catch {} };

  function syncCanvaLinkUI() {
    const map = loadCanvaMap();
    const url = map[getCanvaKey()] || '';
    const inp = $('[data-f="canvaUrl"]');
    const aOpen = $('[data-canva-open]');
    if (inp && document.activeElement !== inp) inp.value = url;
    if (aOpen) aOpen.href = url && /^https?:\/\//i.test(url) ? url : 'https://www.canva.com/';
  }

  function buildClaudePrompt(editOnly = false) {
    const brand = (f('displayBrand') || f('brand') || '').replace(/\.pptx|\.pdf|-\s*Communication\s*by.*/gi, '').trim() || 'แบรนด์';
    const ratio = f('ratio') || '1:1';
    const sizeMap = { '1:1': '1080×1080 px (สี่เหลี่ยมจัตุรัส Facebook)', '4:5': '1080×1350 px (แนวตั้ง Facebook Feed)', '9:16': '1080×1920 px (Story / Reel Cover)', '16:9': '1200×630 px (แนวนอน)' };
    const size = sizeMap[ratio] || '1080×1080 px';
    const headline = f('product') || '-';
    const sub = f('sub') || '';
    const benefits = f('benefits') || '';
    const need = f('need') || '';
    const price = f('price') || '';
    const cta = f('cta') || '';
    const goal = f('goal') || '-';
    const audience = f('customer') || '-';
    const concept = f('concept') || 'Auto';
    const layout = f('layout') || 'Auto';
    const fontFace = f('fontFace') || 'IBM Plex Sans Thai';
    const extra = f('claudeExtra') || f('edit') || '';
    const chosenEls = [...box.querySelectorAll('.mk-chip.on')].map((el) => el.textContent.trim());
    const bgHex = colors[0] || '#104538';
    const accentHex = colors[1] || '#d4af37';
    const inkHex = colors[2] || '#ffffff';

    if (editOnly) {
      return `ช่วยแก้ไขงาน Canva ล่าสุดของแบรนด์ "${brand}" (หัวข้อ: "${headline}") ตามนี้:\n${extra ? `- ${extra}` : '- ปรับการจัดวางให้เด่นขึ้นและอ่านง่ายบนมือถือ'}
\nข้อกำหนด: ใช้ข้อความภาษาไทยสะกดตรงตัว, ห้ามใส่รหัสแคมเปญภายใน, และ${cta ? `ใช้ปุ่ม CTA ว่า "${cta}"` : 'ห้ามเพิ่มปุ่ม CTA เอง'}`;
    }

    return [
      `ช่วยออกแบบโพสต์ Facebook แบบ **Hybrid Layer** ใน Canva ที่ทุกองค์ประกอบแยกชิ้น เคลื่อนย้ายและจัดเรียงใหม่ได้ พร้อมส่งลิงก์งานกลับมาให้ด้วย`,
      ``,
      `ข้อมูลงาน:`,
      `- ชื่อแบรนด์ที่แสดงบนรูป: ${brand} (ห้ามนำชื่อไฟล์/รหัสเดือนปีภายในมาใส่บนรูปเด็ดขาด)`,
      `- ขนาดภาพ Canva: ${size}`,
      `- เป้าหมาย (Objective): ${goal}`,
      `- กลุ่มเป้าหมาย: ${audience}`,
      `- พาดหัวหลัก (Headline): ${headline}`,
      sub ? `- คำโปรยรอง (Subheadline): ${sub}` : '',
      benefits ? `- จุดเด่น / สิทธิประโยชน์ (แยกข้อ ห้ามเขียนซ้ำ Headline):\n${benefits}` : '',
      need ? `- รายละเอียดเพิ่มเติม: ${need}` : '',
      price ? `- ราคา/ตัวเลขสำคัญ: ${price}` : '',
      cta ? `- ปุ่ม CTA: ${cta}` : `- ปุ่ม CTA: ไม่ต้องใส่ปุ่ม CTA ลงในรูป`,
      ``,
      `แนวทางการออกแบบ:`,
      `- สไตล์/เลย์เอาต์: ${concept} / ${layout}`,
      chosenEls.length ? `- ลูกเล่น/องค์ประกอบที่อยากได้: ${chosenEls.join(', ')}` : '',
      `- โทนสีแนะนำ: พื้นหลัง ${bgHex} · สีเน้น ${accentHex} · ตัวอักษร ${inkHex}`,
      `- ฟอนต์ไทยแนะนำ: ${fontFace} (อ่านง่าย คมชัดบนมือถือ)`,
      extra ? `- คำสั่งปรับแต่งเพิ่มเติมจากผู้ใช้: ${extra}` : '',
      ``,
      `โครงสร้าง Hybrid บังคับ (สำคัญมาก):`,
      `1. สร้างภาพ AI เฉพาะพื้นหลังและ Element ตกแต่ง/สินค้า (เช่น ฉาก แสง พร็อพ ไอคอน) แบบ **ห้ามมีตัวหนังสือ โลโก้ หรือตัวเลขฝังอยู่ในภาพ AI เด็ดขาด**`,
      `2. วางข้อความภาษาไทยทั้งหมด (พาดหัว, คำโปรย, สิทธิประโยชน์แต่ละข้อ, ราคา, ชื่อแบรนด์, CTA ถ้ามี) เป็น **Text Layer / Card Layer แยกชิ้น** บน Canva ที่คลิกแก้คำ ย้ายตำแหน่ง และจัดเรียงใหม่ได้อิสระ`,
      `3. สะกดภาษาไทยทุกคำให้ตรงตัว จัดลำดับสายตาให้อ่านง่ายใน 0.5 วินาที และส่งลิงก์ไฟล์ Canva กลับมาเมื่อเสร็จ`
    ].filter((l) => l !== '').join('\n');
  }

  function updateClaudePreview() {
    const pv = $('[data-claude-preview]');
    if (pv) pv.value = buildClaudePrompt(false);
    syncCanvaLinkUI();
  }

  if ($('[data-toggle-aside]')) {
    const asideEl = box.querySelector('aside');
    const wrapEl = asideEl?.parentElement;
    // ซ่อนฝั่งข้อมูลไว้ตั้งแต่เริ่มต้นให้หน้าจอโล่ง กดเปิดเมื่อต้องการแก้ไขได้ทันที
    let asideHidden = false;
    $('[data-toggle-aside]').onclick = () => {
      asideHidden = !asideHidden;
      if (asideEl) asideEl.hidden = asideHidden;
      if (wrapEl) wrapEl.style.gridTemplateColumns = asideHidden ? '1fr' : '';
      $('[data-toggle-aside]').textContent = asideHidden ? 'แสดงข้อมูลงาน (แก้ไขได้)' : 'ซ่อนข้อมูลงาน';
    };
  }

  // เปิดแอป Claude พร้อมบรีฟในช่องพิมพ์ (ผู้ใช้กดส่งเอง)
  if ($('[data-claude-auto]')) {
    $('[data-claude-auto]').onclick = () => {
      if (!f('product').trim()) return say('กรุณาใส่หัวข้อ / สินค้าก่อน');
      const txt = `${buildClaudePrompt(false)}\n\nโหมดอัตโนมัติ: ลงมือสร้างใน Canva จนเสร็จโดยไม่ต้องถามยืนยัน เรื่องสไตล์ให้ตัดสินใจเอง ถ้าลบพื้นหลังภาพไม่ได้ให้วางภาพในกรอบแทน แล้วส่งลิงก์กลับมา`;
      navigator.clipboard?.writeText(txt).catch(() => {});
      window.location.href = `claude://claude.ai/new?q=${encodeURIComponent(txt)}`;
      say('กำลังเปิดแอป Claude — กด Enter เพื่อเริ่มสร้าง (ถ้าแอปไม่เปิด ให้กด "เปิด Claude" แล้ววาง Ctrl+V)');
    };
  }

  if ($('[data-claude-copy]')) {
    $('[data-claude-copy]').onclick = async () => {
      const txt = buildClaudePrompt(false);
      updateClaudePreview();
      try {
        await navigator.clipboard.writeText(txt);
        say('คัดลอกคำสั่งส่ง Claude แล้ว! กด "↗ เปิด Claude" แล้ววาง (Ctrl+V) ได้เลย');
      } catch {
        window.prompt('คัดลอกคำสั่งนี้ไปวางใน Claude', txt);
      }
    };
  }

  if ($('[data-claude-edit-copy]')) {
    $('[data-claude-edit-copy]').onclick = async () => {
      const txt = buildClaudePrompt(true);
      try {
        await navigator.clipboard.writeText(txt);
        say('คัดลอกคำสั่งแก้ไขสั้นๆ แล้ว นำไปวางต่อในแชต Claude เดิมได้เลย');
      } catch {
        window.prompt('คัดลอกคำสั่งแก้ไขนี้', txt);
      }
    };
  }

  if ($('[data-canva-save]')) {
    $('[data-canva-save]').onclick = () => {
      const url = ($('[data-f="canvaUrl"]')?.value || '').trim();
      const map = loadCanvaMap();
      if (url) map[getCanvaKey()] = url;
      else delete map[getCanvaKey()];
      saveCanvaMap(map);
      syncCanvaLinkUI();
      say(url ? 'บันทึกลิงก์งาน Canva ของโพสต์นี้เรียบร้อย' : 'ลบลิงก์ Canva ของโพสต์นี้แล้ว');
    };
  }

  box.addEventListener('input', () => {
    const pv = $('[data-claude-preview]');
    if (pv && pv.closest('details')?.open) pv.value = buildClaudePrompt(false);
  });
  setTimeout(updateClaudePreview, 80);

  // ล็อกโหมด Hybrid เป็นค่าเริ่มต้น (กันเผลอกดสลับกลับไปเจนตัวหนังสือไทยเพี้ยน)
  const modeSel = $('[data-f="genMode"]');
  const unlockCb = $('[data-unlock-mode]');
  if (modeSel && unlockCb) {
    modeSel.value = 'clean2step';
    unlockCb.onchange = () => {
      modeSel.disabled = !unlockCb.checked;
      modeSel.style.background = unlockCb.checked ? '#fff' : '#f1f5f9';
      if (!unlockCb.checked) modeSel.value = 'clean2step';
    };
  }

  // พรีวิวงาน Canva ในกรอบ iframe ภายในหน้าเว็บ (ไม่ต้องสลับแท็บ)
  const toCanvaEmbedUrl = (u) => {
    try {
      const url = new URL(u);
      if (!/canva\.com$/i.test(url.hostname) && !/\.canva\.com$/i.test(url.hostname)) return '';
      if (!url.searchParams.has('embed')) url.searchParams.set('embed', '');
      return url.toString();
    } catch { return ''; }
  };
  if ($('[data-canva-embed-btn]')) {
    $('[data-canva-embed-btn]').onclick = () => {
      const raw = ($('[data-f="canvaUrl"]')?.value || '').trim();
      const embedUrl = toCanvaEmbedUrl(raw);
      if (!embedUrl) { say('กรุณาวางลิงก์ Canva (เช่น https://www.canva.com/design/.../view) ก่อนกดพรีวิว'); return; }
      $('[data-canva-iframe]').src = embedUrl;
      $('[data-canva-embed-wrap]').hidden = false;
      say('กำลังโหลดพรีวิวงาน Canva ในเว็บ...');
    };
  }
  if ($('[data-canva-embed-close]')) {
    $('[data-canva-embed-close]').onclick = () => { $('[data-canva-embed-wrap]').hidden = true; };
  }
})();