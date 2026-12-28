// AI คิดคอนเซ็ปต์ใหม่จากบรีฟ แล้วส่งให้ Claude สร้างใน Canva
(() => {
  const btn = 'padding:9px 14px;border:1px solid var(--line-strong);border-radius:8px;background:#fff;color:var(--brand);cursor:pointer;font-weight:600';
  const main = 'padding:9px 14px;border:1px solid var(--brand);border-radius:8px;background:var(--brand);color:#fff;cursor:pointer;font-weight:600';
  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(760px,94vw);max-height:92vh;border:0;border-radius:12px;padding:22px;overflow:auto;background:#fff;color:var(--ink)';
  box.innerHTML = `<button data-close style="float:right;${btn}">ปิด</button><h2 style="margin-top:0">ให้ AI คิดคอนเซ็ปต์</h2>
    <p data-title style="font-weight:700"></p>
    <select data-mode style="padding:8px;border:1px solid #cbd5e1;border-radius:8px"><option value="full">สวยสุด: สร้างทั้งภาพ แล้วแยกชั้นให้แก้ได้</option><option value="layers">แก้ง่าย: ข้อความแยกชั้นใน Canva</option></select>
    <button data-again style="${btn}">คิดใหม่อีก 3 แบบ</button>
    <p role="status" data-say></p><div data-list></div>`;
  document.body.appendChild(box);
  const $ = (q) => box.querySelector(q);
  const say = (t) => { $('[data-say]').textContent = t; };
  let item = null, busy = false;
  const used = [];
  const brandOf = (c) => String(c.project || '').split(/[_\s(.-]/)[0];
  const brief = (c) => `แบรนด์ที่แสดงบนภาพ: ${brandOf(c)}\nหัวข้อ: ${c.title}\nเป้าหมาย: ${c.objective || '-'}\nรายละเอียด: ${c.need || '-'}`;

  const order = (k) => `ใช้ Canva สร้างโฆษณา Facebook ขนาด 1080×1080 ให้เสร็จโดยไม่ต้องถามยืนยัน แล้วส่งลิงก์ Canva กลับมา

${brief(item)}

คอนเซ็ปต์: ${k.name}
แนวคิด: ${k.idea}
ภาพ: ${k.visual}
พาดหัว: ${k.headline}
ข้อความรอง: ${k.sub}

${$('[data-mode]').value === 'full'
    ? 'สร้างภาพทั้งชิ้นด้วย generate-image โดยให้พาดหัวและข้อความรองเป็นส่วนหนึ่งของการออกแบบ สะกดตรงตามด้านบนทุกตัวอักษร จากนั้นใช้ separate-image-layers แยกภาพนั้นเป็นชั้นที่แก้ข้อความและย้ายองค์ประกอบได้ แล้วส่งลิงก์ดีไซน์แบบแยกชั้น ตรวจว่าข้อความยังสะกดถูกและไม่มีชิ้นหาย ถ้าแยกชั้นไม่สำเร็จให้ส่งภาพเดิมพร้อมบอกเหตุผล'
    : 'สร้างภาพด้วย generate-image โดยไม่มีตัวหนังสือในภาพ เว้นพื้นที่ให้ข้อความ แล้ววางพาดหัว ข้อความรอง และชื่อแบรนด์เป็น Text Layer แยกชิ้น ฟอนต์ Kanit หรือ Prompt'}
ห้ามเติมตัวเลข ราคา โลโก้ เครื่องหมาย หรือสัญลักษณ์สกุลเงินที่บรีฟไม่ได้ให้ ตรวจภาพแล้วถ้าสะกดผิด มือเพี้ยน หรือมีของเกิน ให้สร้างใหม่`;

  async function think() {
    if (busy) return;
    busy = true; say('กำลังอ่านบรีฟและคิดคอนเซ็ปต์...'); $('[data-list]').textContent = '';
    try {
      const session = window.sb && (await window.sb.auth.getSession()).data.session;
      if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
      const r = await fetch('/api/storyboard', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ step: 'concepts', brand: brandOf(item) || '-', topic: `${brief(item)}\nห้ามซ้ำกับไอเดียเหล่านี้: ${used.slice(-12).join(' / ') || '-'}` }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `ผิดพลาด (${r.status})`);
      const list = (JSON.parse(d.text.replace(/^```(json)?|```$/g, '').trim()).concepts || []).slice(0, 3);
      if (!list.length) throw new Error('AI ไม่ได้ส่งคอนเซ็ปต์กลับมา ลองใหม่อีกครั้ง');
      list.forEach((k) => {
        used.push(k.name);
        const el = document.createElement('div');
        el.style.cssText = 'border:1px solid #cbd5e1;border-radius:10px;padding:12px;margin:8px 0';
        const add = (tag, text, css = '') => { const n = document.createElement(tag); n.textContent = text; n.style.cssText = css; el.appendChild(n); return n; };
        add('b', k.name); add('div', k.idea, 'margin:4px 0'); add('div', `พาดหัว: ${k.headline}`); add('small', k.visual, 'display:block;color:#64748b;margin:4px 0');
        add('button', 'สร้างใน Canva ผ่าน Claude', `${main};margin-right:6px`).onclick = () => {
          const t = order(k);
          navigator.clipboard?.writeText(t).catch(() => {});
          window.location.href = `claude://claude.ai/new?q=${encodeURIComponent(t)}`;
          say('เปิดแอป Claude แล้วกด Enter (ถ้าแอปไม่เปิด ให้เปิด claude.ai แล้ววาง Ctrl+V)');
        };
        add('button', 'คัดลอกคำสั่ง', btn).onclick = () => navigator.clipboard.writeText(order(k)).then(() => say('คัดลอกแล้ว')).catch(() => say('คัดลอกไม่ได้'));
        $('[data-list]').appendChild(el);
      });
      say('เลือกคอนเซ็ปต์ที่ชอบ');
    } catch (e) { say(e.message); }
    busy = false;
  }
  window.openConcepts = (c) => { item = c; $('[data-title]').textContent = c.title; box.showModal(); think(); };
  $('[data-again]').onclick = think;
  $('[data-close]').onclick = () => box.close();
})();
