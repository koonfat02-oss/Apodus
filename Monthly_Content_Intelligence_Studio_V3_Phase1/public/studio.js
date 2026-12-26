// AI Storyboard: ดึงโพสต์ → เลือกไอเดีย → storyboard → PPTX / PDF
(() => {
  const css = 'width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit';
  const btn = 'padding:10px 14px;border:0;border-radius:8px;background:#0f7c8c;color:#fff;cursor:pointer';
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const open = document.createElement('button');
  open.textContent = '✨ AI Storyboard';
  open.style.cssText = `${btn};position:fixed;left:12px;bottom:12px;z-index:9999`;
  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(900px,94vw);max-height:90vh;border:0;border-radius:14px;padding:20px;background:#fff;color:#0f172a';
  box.innerHTML = `
    <button type="button" data-close style="float:right;${btn}">ปิด</button><h2 style="margin-top:0">AI Storyboard</h2>
    <form style="display:grid;gap:8px">
      <details><summary>ดึงโพสต์จาก Facebook มาให้ AI วิเคราะห์</summary>
        <input data-page placeholder="Page ID" style="${css}">
        <input data-token type="password" placeholder="Page Access Token (ไม่บันทึก)" style="${css}">
        <button type="button" data-fetch style="${btn}">ดึงโพสต์</button></details>
      <input name="brand" required placeholder="ชื่อแบรนด์" style="${css}">
      <input name="audience" placeholder="กลุ่มเป้าหมาย" style="${css}">
      <input name="tone" placeholder="น้ำเสียง เช่น เป็นกันเอง" style="${css}">
      <textarea name="topic" required rows="2" placeholder="โจทย์" style="${css}"></textarea>
      <textarea name="history" rows="4" placeholder="ข้อมูลโพสต์ที่ได้ผล (ดึงจาก Facebook หรือวางเอง)" style="${css}"></textarea>
      <label>ความยาวคลิป (วินาที)<select name="duration" style="${css}"><option>15</option><option selected>30</option><option>60</option></select></label>
      <button style="${btn}">คิดไอเดีย</button>
    </form>
    <p role="status" data-status></p><div data-ideas></div><div data-board></div>`;
  document.body.append(open, box);
  const $ = (q) => box.querySelector(q);
  const say = (t) => { $('[data-status]').textContent = t; };
  let input, scenes = [], idea, images = [];
  let product, bases = [];
  open.onclick = () => box.showModal();
  $('[data-close]').onclick = () => box.close();

  $('[data-fetch]').onclick = async () => {
    const page = $('[data-page]').value.trim();
    const token = $('[data-token]').value.trim();
    if (!/^\d+$/.test(page) || !token) return say('กรุณาใส่ Page ID (ตัวเลข) และ Token');
    say('กำลังดึงโพสต์...');
    try {
      const fields = 'message,created_time,shares,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)';
      const r = await (await fetch(`https://graph.facebook.com/v25.0/${page}/posts?fields=${fields}&limit=100&access_token=${encodeURIComponent(token)}`)).json();
      if (r.error) throw new Error(r.error.message);
      const posts = r.data.map((p) => ({
        date: p.created_time.slice(0, 10), title: (p.message || '(ไม่มีข้อความ)').replace(/\s+/g, ' ').slice(0, 120),
        like: p.reactions?.summary?.total_count || 0, comment: p.comments?.summary?.total_count || 0, share: p.shares?.count || 0
      })).sort((a, b) => (b.like + b.comment + b.share) - (a.like + a.comment + a.share));
      $('[name=history]').value = `จาก ${posts.length} โพสต์ล่าสุด เรียงตาม engagement สูงสุด\n` +
        posts.slice(0, 10).map((p) => `${p.date} | ${p.title} | ไลก์ ${p.like} คอมเมนต์ ${p.comment} แชร์ ${p.share}`).join('\n');
      say(`ดึงมา ${posts.length} โพสต์ ใส่ 10 อันดับแรกให้แล้ว`);
    } catch (e) { say(`ดึงไม่สำเร็จ: ${e.message}`); }
  };

  async function ask(body) {
    const session = window.sb && (await window.sb.auth.getSession()).data.session;
    if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
    const r = await fetch('/api/storyboard', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(body) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error);
    try { return JSON.parse(data.text.replace(/^```(json)?|```$/g, '').trim()); }
    catch { throw new Error('AI ตอบผิดรูปแบบ ลองกดใหม่อีกครั้ง'); }
  }

  async function run(button, job) {
    button.disabled = true;
    say('กำลังคิด อาจใช้เวลาสักครู่...');
    try { await job(); say(''); } catch (e) { say(e.message); }
    button.disabled = false;
  }

  $('form').onsubmit = (e) => {
    e.preventDefault();
    input = Object.fromEntries(new FormData(e.target));
    run(e.submitter, async () => {
      const d = await ask(input);
      $('[data-board]').innerHTML = '';
      $('[data-ideas]').innerHTML = `<p><b>วิเคราะห์:</b> ${esc(d.insight)}</p>` + d.ideas.map((x, i) =>
        `<div style="border:2px solid ${i === d.recommended ? '#0f7c8c' : '#e2e8f0'};border-radius:10px;padding:12px;margin-bottom:8px">
          <b>${i === d.recommended ? '⭐ แนะนำ: ' : ''}${esc(x.title)}</b><br>Hook: ${esc(x.hook)}<br>${esc(x.reason)}
          ${i === d.recommended ? `<br><i>${esc(d.why)}</i>` : ''}<br><button data-pick="${i}" style="${btn}">เลือกไอเดียนี้</button></div>`).join('');
      box.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => run(b, async () => {
        idea = d.ideas[b.dataset.pick];
        scenes = (await ask({ ...input, step: 'storyboard', idea: `${idea.title} / ${idea.hook}` })).scenes;
        images = [];
        bases = [];
        draw();
      }); });
    });
  };

  function draw() {
    $('[data-board]').innerHTML = `<h3>${esc(idea.title)}</h3><p>กดแก้ข้อความได้ และใส่รูปประกอบแต่ละซีนได้</p><label>รูปสินค้า (PNG พื้นหลังโปร่งใสจะสวยสุด) <input type="file" accept="image/png,image/jpeg" data-product></label>` +
      scenes.map((s, i) => `<fieldset style="border:1px solid #cbd5e1;border-radius:10px;margin-bottom:8px">
        <legend>SCENE ${i + 1} (${esc(s.seconds)} วิ)</legend><input type="file" accept="image/png,image/jpeg" data-img="${i}"> <button type="button" data-gen="${i}" style="${btn}">สร้างภาพ</button> <button type="button" data-add="${i}" style="${btn}">ใส่สินค้า</button> <img data-view="${i}" ${images[i] ? `src="${images[i]}"` : 'hidden'} style="display:block;max-width:180px;border-radius:8px;margin:6px 0"> <button type="button" data-copy="${i}" style="${btn}">คัดลอกคำสั่งสร้างภาพ</button>
        ${[['action', 'Action'], ['script', 'บท'], ['text', 'Text']].map(([k, n]) => `<label>${n}<textarea rows="2" data-i="${i}" data-k="${k}" style="${css}">${esc(s[k])}</textarea></label>`).join('')}
      </fieldset>`).join('') + `<button data-pptx style="${btn}">บันทึก PPTX</button> <button data-pdf style="${btn}">บันทึก PDF</button>`;
    box.querySelectorAll('[data-k]').forEach((t) => { t.oninput = () => { scenes[t.dataset.i][t.dataset.k] = t.value; }; });
    box.querySelectorAll('[data-img]').forEach((f) => { f.onchange = () => {
      const reader = new FileReader();
      reader.onload = () => show(f.dataset.img, reader.result);
      if (f.files[0]) reader.readAsDataURL(f.files[0]);
    }; });
    box.querySelectorAll('[data-copy]').forEach((b) => { b.onclick = async () => {
      const p = `สร้างภาพนิ่งแนวตั้ง 9:16 สมจริง สำหรับ storyboard โฆษณา แบรนด์ ${input.brand}. ภาพในฉาก: ${scenes[b.dataset.copy].action}. ไม่ต้องมีตัวหนังสือหรือโลโก้ในภาพ`;
      try { await navigator.clipboard.writeText(p); say('คัดลอกแล้ว นำไปวางในแอป Gemini เพื่อสร้างภาพ'); }
      catch { window.prompt('คัดลอกข้อความนี้', p); }
    }; });
    box.querySelectorAll('[data-gen]').forEach((b) => { b.onclick = () => run(b, async () => {
      const s = scenes[b.dataset.gen];
      const session = window.sb && (await window.sb.auth.getSession()).data.session;
      if (!session) throw new Error('กรุณาเข้าสู่ระบบก่อน');
      const r = await fetch('/api/image', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ prompt: `photorealistic advertising storyboard frame, ${s.image_prompt || s.action}. no text, no logo` }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      show(b.dataset.gen, data.image);
    }); });
    $('[data-product]').onchange = (e) => {
      const reader = new FileReader();
      reader.onload = () => { product = reader.result; say('เพิ่มรูปสินค้าแล้ว กด "ใส่สินค้า" ในซีนที่ต้องการ'); };
      if (e.target.files[0]) reader.readAsDataURL(e.target.files[0]);
    };
    box.querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => addProduct(b.dataset.add).catch(() => say('เปิดรูปไม่ได้')); });
    $('[data-pptx]').onclick = () => pptx().catch((e) => say(e.message));
    $('[data-pdf]').onclick = pdf;
  }

  const load = (src) => new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = src; });

  async function addProduct(i) {
    if (!product || !images[i]) return say('ต้องมีทั้งรูปสินค้า และรูปของซีนนี้ก่อน');
    const bg = await load(bases[i] || images[i]);
    const item = await load(product);
    const c = document.createElement('canvas');
    c.width = bg.width;
    c.height = bg.height;
    const g = c.getContext('2d');
    g.drawImage(bg, 0, 0);
    const k = Math.min((c.width * 0.4) / item.width, (c.height * 0.4) / item.height);
    g.drawImage(item, (c.width - item.width * k) / 2, c.height * 0.95 - item.height * k, item.width * k, item.height * k);
    const base = bases[i] || images[i];
    show(i, c.toDataURL('image/jpeg', 0.9));
    bases[i] = base;
  }

  function show(i, src) {
    images[i] = src;
    bases[i] = undefined;
    const view = box.querySelector(`[data-view="${i}"]`);
    view.src = src;
    view.hidden = false;
  }

  async function pptx() {
    if (!window.PptxGenJS) await new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
      s.onload = ok;
      s.onerror = () => fail(new Error('โหลดตัวสร้าง PPTX ไม่ได้'));
      document.head.appendChild(s);
    });
    const deck = new window.PptxGenJS();
    deck.layout = 'LAYOUT_WIDE';
    for (let start = 0; start < scenes.length; start += 5) {
      const slide = deck.addSlide();
      slide.background = { color: 'ED1C24' };
      slide.addText(idea.title, { x: 0.2, y: 0.05, w: 12.9, h: 0.45, color: 'FFFFFF', bold: true, fontSize: 18 });
      scenes.slice(start, start + 5).forEach((s, j) => {
        const x = 0.15 + j * 2.64;
        const img = images[start + j];
        if (img) slide.addImage({ data: img, x, y: 0.6, w: 2.45, h: 3.6, sizing: { type: 'cover', w: 2.45, h: 3.6 } });
        else slide.addText('ใส่รูป', { shape: deck.ShapeType.roundRect, x, y: 0.6, w: 2.45, h: 3.6, fill: { color: 'FCE4E4' }, color: 'ED1C24', align: 'center' });
        slide.addText([
          { text: `SCENE ${start + j + 1} (${s.seconds} วิ)`, options: { bold: true, color: 'ED1C24', breakLine: true } },
          { text: `Action : ${s.action}`, options: { breakLine: true } },
          { text: `บท : ${s.script}`, options: { breakLine: true } },
          { text: `Text : ${s.text}` }
        ], { shape: deck.ShapeType.roundRect, rectRadius: 0.1, x, y: 4.35, w: 2.45, h: 3.05, fill: { color: 'FFFFFF' }, color: '111111', fontSize: 10, valign: 'top', fit: 'shrink' });
      });
    }
    await deck.writeFile({ fileName: 'storyboard.pptx' });
  }

  function pdf() {
    const w = window.open('', '_blank');
    if (!w) return say('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาต pop-up');
    w.document.write(`<meta charset="utf-8"><title>storyboard</title><style>@page{size:A4 landscape;margin:8mm}body{font-family:sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#ed1c24;margin:0;padding:8px}
      h2{color:#fff}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.c{background:#fff;border-radius:10px;padding:8px;font-size:11px;break-inside:avoid}img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:8px}</style>
      <h2>${esc(idea.title)}</h2><div class="g">${scenes.map((s, i) => `<div class="c">${images[i] ? `<img src="${images[i]}">` : ''}<b style="color:#ed1c24">SCENE ${i + 1} (${esc(s.seconds)} วิ)</b><p>Action : ${esc(s.action)}</p><p>บท : ${esc(s.script)}</p><p>Text : ${esc(s.text)}</p></div>`).join('')}</div>`);
    w.document.close();
    setTimeout(() => w.print(), 500);
  }
})();
