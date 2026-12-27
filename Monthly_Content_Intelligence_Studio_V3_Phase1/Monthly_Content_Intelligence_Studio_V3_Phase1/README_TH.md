> สำหรับการอัปเดต Mockup Studio อ่าน START_V4_TH.md ก่อน ส่วนด้านล่างเป็นคู่มือระบบเดิม

# Monthly Content Intelligence Studio V3 — Phase 1 Starter

ชุดเริ่มต้น Full-stack สำหรับย้ายจาก HTML เดิมไปสู่ Vercel + Supabase โดยรักษาหน้ารายงานเดิมไว้

## สิ่งที่อยู่ในชุดนี้

- `public/index.html` — HTML รุ่น Auto Page Metrics ที่ได้รับจากโปรเจกต์เดิม คงฟังก์ชันเดิมไว้
- `api/health.js` — ตรวจสอบสถานะ API และการตั้งค่า Database
- `api/public-config.js` — ส่งเฉพาะ Supabase URL และ anon key (เป็น public client key; ต้องเปิด RLS)
- `supabase/migrations/001_v3_core.sql` — Schema สำหรับ organizations, users, brands, social accounts, posts, metrics, reports, AI, storyboard, assets, calendar และ feedback
- `vercel.json` — headers พื้นฐาน
- `.env.example` — รายชื่อตัวแปรสภาพแวดล้อม

## ข้อจำกัดสำคัญของ Phase 1 Starter

1. นี่คือโครงสร้างพร้อมต่อยอด ไม่ใช่ระบบ Login/Cloud Sync ที่เชื่อมเสร็จแล้ว
2. หน้า HTML เดิมยังทำงานด้วย LocalStorage และยังเรียก Facebook Graph API จาก Browser ตามพฤติกรรมเดิม จึง **อย่าใส่ Page Access Token จริงในเว็บไซต์ Production ที่เปิดให้บุคคลอื่นใช้** จนกว่าจะย้ายการเรียก Facebook ไป Backend ในขั้นต่อไป
3. ยังไม่มีการย้ายข้อมูล LocalStorage เข้า Supabase อัตโนมัติ ให้กด Backup JSON ในระบบเดิมและเก็บไฟล์ไว้อย่างน้อย 2 ชุดก่อนเริ่ม migration
4. ตาราง `social_account_secrets` ไม่มี RLS policy สำหรับ browser และถูก revoke สิทธิ์ client ไว้โดยตั้งใจ ต้องเข้าถึงผ่าน Backend ที่ตรวจสอบสิทธิ์และเข้ารหัส Token เท่านั้น
5. ห้ามนำ `SUPABASE_SERVICE_ROLE_KEY`, `TOKEN_ENCRYPTION_KEY` หรือ AI API keys ไปไว้ใน HTML หรือส่งผ่าน endpoint สาธารณะ

## วิธีเริ่มใช้งาน

### A. สำรองข้อมูลเดิม

1. เปิดเว็บไซต์เดิม
2. เข้า Backup
3. ดาวน์โหลด Backup JSON และ CSV ที่จำเป็น
4. เก็บไฟล์ไว้นอกเว็บไซต์ก่อน Deploy เวอร์ชันใหม่

### B. สร้าง Supabase

1. สร้าง Project ที่ https://supabase.com/dashboard
2. เปิด SQL Editor
3. รันไฟล์ `supabase/migrations/001_v3_core.sql` ทั้งไฟล์
4. ไปที่ Project Settings → API แล้วคัดลอก Project URL และ anon/publishable key
5. ตั้งค่า Authentication → URL Configuration ให้ตรงกับโดเมน Vercel และ localhost ที่ใช้ทดสอบ

### C. Deploy ผ่าน Vercel

การอัปโหลด HTML อย่างเดียวผ่านหน้า Dashboard ไม่สามารถติดตั้ง Serverless Functions ใน `/api` ได้ครบถ้วน

วิธีที่แนะนำ:

**ตัวเลือก 1 — GitHub (แนะนำ)**
1. แตก ZIP นี้
2. สร้าง GitHub repository ใหม่และอัปโหลดไฟล์ทั้งหมด
3. ใน Vercel เลือก Add New → Project → Import Git Repository
4. Framework Preset เลือก Other; Build Command เว้นว่าง; Output Directory เป็น `public`
5. ตั้ง Root Directory เป็นโฟลเดอร์โปรเจกต์
6. เพิ่ม Environment Variables: `SUPABASE_URL`, `SUPABASE_ANON_KEY`
7. Deploy

**ตัวเลือก 2 — Vercel CLI**
1. ติดตั้ง Node.js LTS และ Vercel CLI (`npm i -g vercel`)
2. เปิด Terminal ในโฟลเดอร์โปรเจกต์
3. รัน `vercel` เพื่อตั้งค่าโปรเจกต์
4. เพิ่ม Environment Variables ผ่าน Vercel Dashboard → Settings → Environment Variables
5. รัน `vercel --prod`

### D. ตรวจสอบหลัง Deploy

- เปิด `https://YOUR_DOMAIN/api/health` ต้องได้ JSON ที่ `ok: true`
- เปิด `https://YOUR_DOMAIN/api/public-config` ตรวจว่า `supabaseConfigured` เป็น true หลังตั้งค่า Environment Variables
- เปิดหน้าแรก ตรวจว่า HTML เดิมยังโหลดได้

## ตัวแปร Environment

| Name | ใช้ที่ไหน | เปิดเผยใน Browser ได้ไหม |
|---|---|---|
| `SUPABASE_URL` | Backend/config | URL ไม่ใช่ความลับ |
| `SUPABASE_ANON_KEY` | Supabase client | ได้ เมื่อ RLS ถูกต้อง |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend เท่านั้น | **ห้าม** |
| `TOKEN_ENCRYPTION_KEY` | Backend เท่านั้น | **ห้าม** |
| `OPENAI_API_KEY` | Backend เท่านั้น | **ห้าม** |
| `GEMINI_API_KEY` | Backend เท่านั้น | **ห้าม** |
| `ANTHROPIC_API_KEY` | Backend เท่านั้น | **ห้าม** |

## ลำดับพัฒนาถัดไป

1. Phase 1A: เชื่อม Supabase Auth (สมัคร/เข้าสู่ระบบ/ออกจากระบบ)
2. Phase 1B: Organization + Brand CRUD และ RLS tests
3. Phase 1C: นำเข้า Backup JSON เดิมเข้า Cloud Database พร้อมตรวจสอบข้อมูลซ้ำ
4. Phase 1D: ย้าย Facebook Graph API ไป Backend และเข้ารหัส Token
5. Phase 2: AI Model Router, AI Analysis และบันทึกต้นทุน/ผลลัพธ์

## การทดสอบก่อนใช้งานจริง

- ทดสอบด้วยบัญชีผู้ใช้ 2 บัญชีและ 2 organizations เพื่อยืนยันว่าอ่านข้อมูลข้าม tenant ไม่ได้
- ทดสอบว่า anon user อ่านตารางลูกค้าไม่ได้
- ทดสอบว่า browser อ่าน `social_account_secrets` ไม่ได้
- ทดสอบ Backup/Restore ก่อนนำข้อมูลจริงเข้า Cloud

