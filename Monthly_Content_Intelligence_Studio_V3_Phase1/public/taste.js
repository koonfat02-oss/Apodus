// จำว่าผู้ใช้ชอบหรือไม่ชอบแบบไหน แล้วส่งให้ AI ใช้ตอนออกแบบและตอนตรวจงาน
// แนวที่ไม่ชอบซ้ำ ๆ จะไม่ถูกทำให้อีก
(() => {
  const KEY = 'mcis_taste_v1', MAX = 60;
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // true = เหตุผลเกี่ยวกับการจัดวาง จึงนับว่าไม่ชอบแนวนั้น
  const WHY = { 'จัดวางแปลก': true, 'รกหรืออ่านยาก': true, 'ไม่ดึงดูด': true, 'ภาพดูไม่จริง': false, 'ข้อความไม่โดน': false };
  const USED = 'นำไปใช้จริง';
  const good = (x) => x && typeof x.id === 'string' && typeof x.like === 'boolean' && typeof x.layout === 'string';
  const all = () => { try { const x = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(x) ? x.filter(good) : []; } catch { return []; } };
  const save = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); return true; } catch { return false; } };

  function rate(v, like, why = '') {
    const list = all().filter((x) => x.id !== v.tasteId);
    if (like === null) { v.tasteId = ''; return save(list); }
    v.tasteId ||= `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    return save([...list, { id: v.tasteId, like, why, layout: v.layout, who: v.who || '', name: v.style_name || '', medium: v.medium || '', font: v.font, head: v.copy.head }]);
  }
  const of = (v) => (v.tasteId ? all().find((x) => x.id === v.tasteId) : null);
  const line = (x) => `- ${window.Compose.LAYOUTS[x.layout] || x.layout} (${x.layout}) / ${x.name} / ${x.medium} / ฟอนต์ ${x.font} / พาดหัว "${x.head}"${x.why ? ` / ${x.why}` : ''}`;
  // งานของแบรนด์เดียวกันมาก่อน แล้วเอาที่ใหม่กว่า
  function text(who) {
    const list = all().reverse().sort((a, b) => (b.who === who) - (a.who === who));
    const part = (like, name) => { const l = list.filter((x) => x.like === like).slice(0, 6); return l.length ? `${name}\n${l.map(line).join('\n')}` : ''; };
    return [part(true, 'ชอบ'), part(false, 'ไม่ชอบ')].filter(Boolean).join('\n');
  }
  function avoid() {
    const sum = {};
    all().forEach((x) => { if (x.like) sum[x.layout] = (sum[x.layout] || 0) - 1; else if (WHY[x.why] !== false) sum[x.layout] = (sum[x.layout] || 0) + 1; });
    return Object.keys(sum).filter((k) => !['scene', 'ready'].includes(k) && sum[k] >= 2); // ฉากโฆษณาเปลี่ยนไอเดียทุกครั้ง จึงไม่ตัดทั้งแนว
  }

  function row(v) {
    const t = of(v), b = (like, name) => `<button type="button" class="link-btn" data-rate="${like}" aria-pressed="${t?.like === like}">${name}</button>`;
    return `<div class="taste">${b(true, 'ชอบ')}${b(false, 'ไม่ชอบ')}${t && !t.like ? `<div class="taste-why">${Object.keys(WHY).map((w) => `<button type="button" data-why="${esc(w)}" aria-pressed="${t.why === w}">${esc(w)}</button>`).join('')}</div>` : ''}</div>`;
  }
  // คืนข้อความเมื่อกดปุ่มในแถวนี้ ถ้าไม่ใช่ปุ่มของที่นี่คืน ''
  function click(e, v) {
    const b = e.target.closest('[data-rate], [data-why]');
    if (!b || !v) return '';
    const t = of(v);
    let ok, say;
    if (b.dataset.why) { ok = rate(v, false, t?.why === b.dataset.why ? '' : b.dataset.why); say = 'จำเหตุผลไว้แล้ว งานถัดไปจะเลี่ยงแบบนี้'; }
    else {
      const like = b.dataset.rate === 'true', off = t?.like === like;
      ok = rate(v, off ? null : like);
      say = off ? 'ลบความชอบของแบบนี้แล้ว' : like ? 'จำไว้แล้ว งานถัดไปจะทำแนวนี้มากขึ้น' : 'จำไว้แล้ว งานถัดไปจะเลี่ยงแบบนี้';
    }
    const at = b.dataset.why ? `[data-why="${b.dataset.why}"]` : `[data-rate="${b.dataset.rate}"]`, old = b.closest('.taste'), box = old.parentElement;
    old.outerHTML = row(v);
    box.querySelector(at)?.focus();
    return ok ? say : 'บันทึกความชอบไม่ได้ เพราะพื้นที่ในเบราว์เซอร์เต็ม';
  }

  window.Taste = {
    all, text, avoid, row, click,
    // ดาวน์โหลดหรือส่งงานต่อ ถือว่าแบบนั้นใช้ได้ ถ้ายังไม่ได้กดบอกไว้
    used: (v) => { if (v && !of(v)) rate(v, true, USED); },
    merge: (list) => { if (!Array.isArray(list)) return; const have = new Set(all().map((x) => x.id)); save([...list.filter((x) => good(x) && !have.has(x.id)), ...all()]); }
  };
})();
