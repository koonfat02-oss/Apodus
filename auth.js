// หน้าเข้าสู่ระบบด้วย Supabase Auth
(async () => {
  const gate = document.createElement('div');
  gate.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0f172a;display:flex;align-items:center;justify-content:center;padding:16px;font-family:sans-serif';
  gate.innerHTML = `
    <form style="background:#fff;color:#0f172a;padding:28px;border-radius:14px;width:100%;max-width:360px;display:grid;gap:12px">
      <h2 style="margin:0">เข้าสู่ระบบ</h2>
      <input name="email" type="email" required placeholder="อีเมล" autocomplete="email" style="padding:12px;border:1px solid #cbd5e1;border-radius:8px">
      <input name="password" type="password" required minlength="8" placeholder="รหัสผ่าน (8 ตัวขึ้นไป)" autocomplete="current-password" style="padding:12px;border:1px solid #cbd5e1;border-radius:8px">
      <button value="in" style="padding:12px;border:0;border-radius:8px;background:#0f7c8c;color:#fff;cursor:pointer">เข้าสู่ระบบ</button>
      <button value="up" style="padding:12px;border:1px solid #0f7c8c;border-radius:8px;background:#fff;color:#0f7c8c;cursor:pointer">สมัครสมาชิก</button>
      <p role="status" style="margin:0;font-size:14px">กำลังตรวจสอบ...</p>
    </form>`;
  document.body.appendChild(gate);
  const form = gate.querySelector('form');
  const say = (t) => { gate.querySelector('p').textContent = t; };

  try {
    if (!window.supabase) throw new Error('โหลดไลบรารี Supabase ไม่ได้');
    const config = await (await fetch('/api/public-config')).json();
    if (!config.supabaseConfigured) throw new Error('ยังไม่ได้ตั้งค่า Supabase ใน Vercel');
    const client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
    window.sb = client;

    const logout = document.createElement('button');
    logout.textContent = 'ออกจากระบบ';
    logout.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483646;padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;cursor:pointer';
    logout.onclick = async () => { await client.auth.signOut(); location.reload(); };

    const enter = () => { gate.remove(); document.body.appendChild(logout); };
    const { data } = await client.auth.getSession();
    if (data.session) return enter();
    say('');

    form.onsubmit = async (e) => {
      e.preventDefault();
      say('กำลังดำเนินการ...');
      const cred = { email: form.email.value.trim(), password: form.password.value };
      const signUp = e.submitter && e.submitter.value === 'up';
      const res = signUp
        ? await client.auth.signUp({ ...cred, options: { emailRedirectTo: location.origin } })
        : await client.auth.signInWithPassword(cred);
      if (res.error) return say(res.error.message);
      if (res.data.session) return enter();
      say('กรุณาเปิดอีเมลแล้วกดลิงก์ยืนยัน จากนั้นกลับมาเข้าสู่ระบบ');
    };
  } catch (err) {
    say(err.message);
  }
})();
