// ชิ้นส่วนที่ Mockup, Storyboard และทำให้ทั้งไฟล์ ใช้ร่วมกัน: เลือกตัวอย่างงาน ตรวจและแก้ข้อความเอง แคปชัน และคำถามลูกค้า
(() => {
  const K = window.Creator;
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const faqText = (faq) => (faq || []).filter((x) => x.q && x.a).map((x) => `ถาม: ${x.q}\nตอบ: ${x.a}`).join('\n\n');
  const block = (title, text) => (text ? `<details><summary>${title}</summary><p class="ck-text">${esc(text)}</p><button type="button" class="link-btn" data-ck-copy>คัดลอก</button></details>` : '');
  const checks = (found) => (found.length ? `<div class="ck-warn"><b>จุดที่ต้องใช้ข้อมูลจากคุณ</b><ul>${found.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '');

  // ตรวจผลหนึ่งงาน รับรูปแบบเดียวกับที่โหมดอัตโนมัติเก็บ
  function review(out, source = '') {
    if (out.kind === 'video') return K.check({ source, copy: [out.caption, faqText(out.plan?.faq), ...out.scenes.flatMap((s) => [s.script, s.text])].join('\n') });
    return K.check({
      source, aiPhoto: out.variations.some((v) => v.photo && 'ai' in v), labelled: out.variations.every((v) => !v.photo || v.ai !== false),
      copy: [out.brief?.caption, faqText(out.brief?.faq), ...out.variations.flatMap((v) => [v.copy.head, v.copy.sub, v.copy.points, v.copy.number, v.copy.cta])].join('\n')
    });
  }

  // แก้ข้อความที่ตรวจไม่ผ่านให้เอง fields = [ที่เก็บ, ชื่อช่อง, ตัดทิ้งได้ไหม]
  // เรียก AI ครั้งเดียวเมื่อมีจุดผิดเท่านั้น ถ้ายังไม่ผ่านและตัดได้ จะตัดออก
  async function fix(fields, source, brand) {
    const wrong = (t) => K.check({ copy: t, source });
    const bad = new Map();
    for (const f of fields) {
      const t = String(f[0][f[1]] || '');
      if (t.trim() && !source.includes(t) && wrong(t).length) bad.set(t, [...(bad.get(t) || []), f]);
    }
    if (!bad.size) return;
    const texts = [...bad.keys()].slice(0, 40);
    let fresh = [];
    try { fresh = (await window.studioAI({ step: 'repair', brand: brand || '-', topic: source, texts, problems: texts.map((t) => wrong(t).join(' / ')) })).texts || []; } catch { /* AI ไม่ว่าง ใช้วิธีตัดออกแทน */ }
    if (fresh.length !== texts.length) fresh = [];
    texts.forEach((old, i) => {
      let t = String(fresh[i] || '').trim();
      if (!t || wrong(t).length >= wrong(old).length) t = old;
      if (wrong(t).length) { // ยังไม่ผ่าน ตัดเฉพาะบรรทัดที่ผิดออก
        const keep = t.split('\n').filter((l) => !wrong(l).length).join('\n').replace(/\n{3,}/g, '\n\n').trim();
        if (keep) t = keep;
      }
      bad.get(old).forEach(([at, key, loose]) => { at[key] = loose && wrong(t).length ? '' : t; });
    });
  }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-ck-copy]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.previousElementSibling.textContent); b.textContent = 'คัดลอกแล้ว'; } catch { b.textContent = 'คัดลอกไม่ได้ ให้เลือกข้อความเอง'; }
  });
  window.CreatorKit = { pick: K.examples, faqText, block, checks, review, fix };
})();
