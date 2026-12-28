// ให้ AI ร่างบทวิเคราะห์ในรายงานลูกค้า จากตัวเลขของเดือนที่เลือกเท่านั้น
(() => {
  const el = (id) => document.getElementById(id);
  const num = (v) => { const n = Number(String(v ?? '').replace(/,/g, '')); return String(v ?? '').trim() && Number.isFinite(n) ? n : null; };

  function collect(month) {
    const store = loadClientStore();
    const before = (() => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 2, 1)); return d.toISOString().slice(0, 7); })();
    const total = (m) => { const s = sumPosts(getMonthPosts(m)); return s.posts ? { โพสต์: s.posts, วิว: s.views, ไลก์: s.likes, คอมเมนต์: s.comments, แชร์: s.shares, engagement_rate_pct: s.engRate } : null; };
    const now = total(month), prev = total(before);
    const change = {};
    if (now && prev) ['โพสต์', 'วิว', 'ไลก์', 'คอมเมนต์', 'แชร์'].forEach((k) => { if (prev[k]) change[`${k}_pct`] = Number((((now[k] - prev[k]) / prev[k]) * 100).toFixed(1)); });
    const row = (p) => {
      const ex = store.posts?.[p.post_id] || {};
      const o = { หัวข้อ: p.title, วันที่: p.created_time, รูปแบบ: p.format, วิว: p.views, ไลก์: p.likes, คอมเมนต์: p.comments, แชร์: p.shares, engagement_rate_pct: sumPosts([p]).engRate };
      if (p.hour >= 0) o.ชั่วโมงที่โพสต์ = p.hour;
      if (ex.objective) o.วัตถุประสงค์ = ex.objective;
      [['reach', 'การเข้าถึง'], ['save', 'บันทึก'], ['click', 'คลิก']].forEach(([k, l]) => { if (num(ex[k]) !== null) o[l] = num(ex[k]); });
      return o;
    };
    const posts = [...getMonthPosts(month)].sort((a, b) => b.views - a.views);
    const formats = {};
    posts.forEach((p) => (formats[p.format] ||= []).push(p));
    const page = (m) => { const r = store.page?.[m] || {}; const o = {}; PAGE_FIELDS.forEach(([k, l]) => { if (num(r[k]) !== null) o[l] = num(r[k]); }); return Object.keys(o).length ? o : null; };
    return {
      เดือน: month, รวมเดือนนี้: now, เดือนก่อน: before, รวมเดือนก่อน: prev, เปลี่ยนแปลง: change,
      ตัวเลขเพจเดือนนี้: page(month), ตัวเลขเพจเดือนก่อน: page(before),
      เฉลี่ยตามรูปแบบ: Object.entries(formats).map(([f, l]) => ({ รูปแบบ: f, โพสต์: l.length, วิวเฉลี่ย: Math.round(sumPosts(l).views / l.length), engagement_rate_pct: sumPosts(l).engRate })),
      โพสต์วิวสูงสุด: posts.slice(0, 5).map(row),
      โพสต์วิวต่ำสุด: posts.length > 5 ? posts.slice(Math.max(5, posts.length - 3)).map(row) : []
    };
  }

  // ตัวเลขในร่างที่ไม่มีในข้อมูล ให้คนตรวจก่อนส่งลูกค้า (ข้ามเลข 0-10 ที่มักเป็นจำนวนข้อหรือจำนวนโพสต์)
  function strangeNumbers(text, source) {
    const tokens = (s) => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number);
    const known = new Set(tokens(source));
    const near = (n) => known.has(n) || [...known].some((k) => k > 10 && Math.round(k) === n);
    return [...new Set(tokens(text).filter((n) => n > 10 && !near(n)))];
  }
  window.Insights = { collect, strangeNumbers };

  window.addEventListener('DOMContentLoaded', () => {
    el('draftInsights').onclick = async () => {
      const month = state.clientMonth;
      const say = (t) => { el('draftSay').textContent = t; };
      if (!month || !getMonthPosts(month).length) return say('เดือนนี้ยังไม่มีโพสต์ให้วิเคราะห์');
      const texts = () => loadClientStore().texts?.[month] || {};
      const empty = TX_KEYS.filter((k) => !(texts()[k] || '').trim());
      if (!empty.length) return say('เขียนครบทุกหัวข้อแล้ว ถ้าต้องการร่างใหม่ ให้ลบข้อความในหัวข้อนั้นก่อน');
      const btn = el('draftInsights');
      btn.disabled = true; say('กำลังอ่านตัวเลขและร่างบทวิเคราะห์...');
      try {
        const source = JSON.stringify(collect(month));
        const b = window.Brands.active();
        const d = await window.studioAI({ step: 'analysis', brand: b.name, audience: b.audience, tone: b.tone, data: source });
        // เขียนเฉพาะหัวข้อที่ยังว่าง ณ ตอนที่ AI ตอบกลับ
        const st = loadClientStore();
        st.texts = st.texts || {}; st.texts[month] = st.texts[month] || {};
        const filled = TX_KEYS.filter((k) => !(st.texts[month][k] || '').trim() && String(d[k] || '').trim());
        filled.forEach((k) => { st.texts[month][k] = String(d[k]).trim(); });
        saveClientStore(st);
        if (!filled.length || filled.some((k) => !texts()[k])) throw new Error('บันทึกร่างไม่ได้ พื้นที่เก็บในเบราว์เซอร์อาจเต็ม');
        renderMonthlyTabs();
        const odd = strangeNumbers(filled.map((k) => d[k]).join('\n'), source);
        say(`ร่างให้ ${filled.length} หัวข้อของเดือน ${month} แล้ว อ่านและแก้ก่อนส่งลูกค้า${odd.length ? ` ตัวเลขที่ไม่พบในข้อมูล: ${odd.map((n) => n.toLocaleString('en-US')).join(', ')}` : ''}`);
      } catch (e) { say(e.message || 'ร่างไม่สำเร็จ ลองใหม่อีกครั้ง'); }
      btn.disabled = false;
    };
  });
})();
