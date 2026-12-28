// พื้นที่ทำงานแยกตามแบรนด์: ข้อมูลทุกอย่างที่เก็บในเบราว์เซอร์จะแยกตามแบรนด์ที่เลือกอยู่
// แบรนด์แรกใช้ชื่อคีย์เดิมของระบบ ข้อมูลที่เคยบันทึกไว้จึงอยู่ครบ
(() => {
  const KEY = 'mcis_brands_v1';
  const DATA_KEYS = ['monthly_report_studio_v2_snapshots', 'monthly_report_studio_client_deck_v1', 'studio_mockup_recent_styles_v1', 'mcis_canva_links_v1', 'mcis_workspace_v1', 'mcis_calendar_v1', 'mcis_brand_themes_v1'];
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };

  let db = read(KEY);
  if (!db?.list?.length) {
    const kit = read('studio_mockup_brand_kit_v1') || {};
    const name = read('monthly_report_studio_client_deck_v1')?.brand || kit.displayBrand || 'แบรนด์ของฉัน';
    db = { active: 'main', list: [{ id: 'main', name, logo: kit.logoDataUrl || '', colors: kit.colors || null, fontFace: kit.fontFace || '', audience: '', tone: '', pageId: '' }] };
  }
  // สีตั้งต้นของแบบฟอร์มไม่ใช่สีที่ผู้ใช้เลือก ถ้าเคยติดไปกับการบันทึก ให้ถือว่ายังไม่ได้ตั้งสี
  const BLANK = ['#104538', '#d4af37', '#ffffff'];
  const chosen = (c) => (c?.length === 3 && c.join() !== BLANK.join() ? c : null);
  db.list.forEach((b) => { b.colors = chosen(b.colors); });
  // เปิดไว้หลายแท็บ: รับรายชื่อแบรนด์ล่าสุด แต่แท็บนี้ยังทำงานกับแบรนด์เดิม
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const next = read(KEY);
    if (next?.list?.some((b) => b.id === db.active)) db.list = next.list;
  });
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { return false; } };
  const active = () => db.list.find((b) => b.id === db.active) || db.list[0];
  const keyFor = (base, id) => (id === 'main' ? base : `${base}::${id}`);

  window.brandKey = (base) => keyFor(base, active().id);
  window.Brands = {
    active,
    all: () => db.list,
    save(patch) {
      const before = { ...active() };
      Object.assign(active(), patch);
      if (store()) return true;
      Object.assign(active(), before);
      return false;
    },
    beforeSwitch: null, // index.html ใช้บันทึกงานค้างก่อนเปลี่ยนแบรนด์
    toolsTouched: false // มีงานในเครื่องมือ AI ที่ยังไม่ได้ดาวน์โหลด
  };

  const leave = () => {
    if (window.Brands.toolsTouched && !window.confirm('งานที่ค้างในหน้าเขียนบท Mockup หรือเทมเพลตจะถูกล้าง ต้องการเปลี่ยนแบรนด์หรือไม่')) return false;
    window.Brands.beforeSwitch?.();
    return true;
  };
  // โหลดหน้าใหม่ทุกครั้งที่เปลี่ยนแบรนด์ เพื่อไม่ให้รูป ข้อความ หรือ Token ของแบรนด์เดิมค้างอยู่
  const open = (id, page) => { db.active = id; store(); if (page) location.hash = page; location.reload(); };

  window.addEventListener('DOMContentLoaded', () => {
    const el = (id) => document.getElementById(id);
    const select = el('brandSelect');
    const form = el('brandForm');
    const say = (t) => { el('brandSay').textContent = t; };
    const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let logo = active().logo || '';

    const drawList = () => {
      select.innerHTML = db.list.map((b) => `<option value="${esc(b.id)}" ${b.id === active().id ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
      el('brandTitle').textContent = active().name;
      el('brandDelete').disabled = db.list.length < 2;
    };
    const drawLogo = () => { el('brandLogo').hidden = !logo; if (logo) el('brandLogo').src = logo; el('brandLogoClear').hidden = !logo; };
    const fill = () => {
      const b = active();
      ['name', 'audience', 'tone', 'pageId'].forEach((k) => { form.elements[k].value = b[k] || ''; });
      form.elements.fontFace.value = b.fontFace || 'Prompt';
      (b.colors || BLANK).forEach((c, i) => { form.elements[`color${i}`].value = c; });
      drawLogo();
    };
    drawList(); fill();
    if (active().pageId) el('pageIdInput').value = active().pageId;

    select.onchange = () => { if (leave()) open(select.value); else drawList(); };

    form.elements.logoFile.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 400 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        logo = c.toDataURL('image/png');
        URL.revokeObjectURL(img.src);
        drawLogo(); say('กด “บันทึกแบรนด์” เพื่อใช้โลโก้นี้');
      };
      img.onerror = () => say('เปิดไฟล์โลโก้ไม่ได้ ลองใช้ PNG หรือ JPG');
      img.src = URL.createObjectURL(file);
    };
    el('brandLogoClear').onclick = () => { logo = ''; form.elements.logoFile.value = ''; drawLogo(); };

    form.onsubmit = (e) => {
      e.preventDefault();
      const f = form.elements;
      const name = f.name.value.trim();
      if (!name) return say('กรุณาใส่ชื่อแบรนด์');
      const oldName = active().name;
      const ok = window.Brands.save({
        name, audience: f.audience.value.trim(), tone: f.tone.value.trim(), pageId: f.pageId.value.trim(),
        fontFace: f.fontFace.value, colors: chosen([0, 1, 2].map((i) => f[`color${i}`].value)), logo
      });
      if (!ok) return say('บันทึกไม่ได้ เพราะพื้นที่เก็บในเบราว์เซอร์เต็ม ลองลบ Snapshot เก่าหรือใช้โลโก้ไฟล์เล็กลง');
      drawList();
      el('pageIdInput').value = active().pageId;
      const report = el('clientNameInput');
      if (report.value === oldName && oldName !== name) { report.value = el('clientBrandInput').value = name; report.dispatchEvent(new Event('input')); }
      window.dispatchEvent(new Event('brandsaved'));
      say('บันทึกแบรนด์แล้ว');
    };

    el('brandAdd').onsubmit = (e) => {
      e.preventDefault();
      const name = e.target.elements.newName.value.trim();
      if (!name) return;
      if (db.list.some((b) => b.name.toLowerCase() === name.toLowerCase())) return say(`มีแบรนด์ “${name}” อยู่แล้ว`);
      if (!leave()) return;
      const id = `b${Date.now().toString(36)}`;
      db.list.push({ id, name, logo: '', colors: null, fontFace: '', audience: '', tone: '', pageId: '' });
      if (!store()) { db.list.pop(); return say('เพิ่มแบรนด์ไม่ได้ เพราะพื้นที่เก็บในเบราว์เซอร์เต็ม'); }
      open(id, 'brands');
    };

    el('brandDelete').onclick = async () => {
      const b = active();
      if (db.list.length < 2) return;
      if (!window.confirm(`ลบ “${b.name}” พร้อมรายงาน ปฏิทิน ภาพอ้างอิง และ Snapshot ทั้งหมดของแบรนด์นี้ การลบนี้กู้คืนไม่ได้`)) return;
      window.Brands.beforeSwitch = null;
      window.Brands.deleting = true;
      DATA_KEYS.forEach((k) => localStorage.removeItem(keyFor(k, b.id)));
      await Promise.all([window.Refs, window.Autopilot].map((x) => x?.clear(b.id).catch(() => {})));
      db.list = db.list.filter((x) => x.id !== b.id);
      open(db.list[0].id, 'brands');
    };

    document.addEventListener('input', (e) => { if (e.target.closest('.tool')) window.Brands.toolsTouched = true; });
  });
})();
