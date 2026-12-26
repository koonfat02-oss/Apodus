// หน้าต่าง AI Storyboard
(() => {
  const open = document.createElement('button');
  open.textContent = '✨ AI Storyboard';
  open.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;padding:10px 16px;border:0;border-radius:8px;background:#0f7c8c;color:#fff;cursor:pointer';
  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(720px,94vw);max-height:90vh;border:0;border-radius:14px;padding:20px;background:#fff;color:#0f172a';
  const field = 'width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit';
  box.innerHTML = `
    <form style="display:grid;gap:8px">
      <h2 style="margin:0">AI Storyboard</h2>
      <input name="brand" required placeholder="ชื่อแบรนด์" style="${field}">
      <input name="audience" placeholder="กลุ่มเป้าหมาย" style="${field}">
      <input name="tone" placeholder="น้ำเสียง เช่น เป็นกันเอง" style="${field}">
      <textarea name="topic" required rows="2" placeholder="โจทย์ เช่น โปรปีใหม่" style="${field}"></textarea>
      <textarea name="history" rows="3" placeholder="วางชื่อโพสต์ที่ได้ผลและยอด (ถ้ามี)" style="${field}"></textarea>
      <select name="duration" style="${field}"><option>15</option><option selected>30</option><option>60</option></select>
      <button style="padding:10px">สร้าง</button>
      <button type="button" data-close style="padding:10px">ปิด</button>
      <button type="button" data-save hidden style="padding:10px">ดาวน์โหลดผลลัพธ์</button>
      <pre role="status" style="white-space:pre-wrap;font:inherit;margin:0"></pre>
    </form>`;
  document.body.append(open, box);
  const form = box.querySelector('form');
  const out = box.querySelector('pre');
  const save = box.querySelector('[data-save]');
  open.onclick = () => box.showModal();
  box.querySelector('[data-close]').onclick = () => box.close();
  save.onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([out.textContent], { type: 'text/plain;charset=utf-8' }));
    a.download = 'storyboard.txt';
    a.click();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const send = e.submitter;
    const body = Object.fromEntries(new FormData(form));
    send.disabled = true;
    save.hidden = true;
    out.textContent = 'กำลังคิด อาจใช้เวลาสักครู่...';
    try {
      const session = window.sb && (await window.sb.auth.getSession()).data.session;
      if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
      const r = await fetch('/api/storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(body)
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      out.textContent = data.text;
      save.hidden = false;
    } catch (err) {
      out.textContent = err.message;
    }
    send.disabled = false;
  };
})();
