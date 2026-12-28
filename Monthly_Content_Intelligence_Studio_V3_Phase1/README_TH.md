# Content Studio (Monthly Content Intelligence Studio V3)

เว็บสำหรับทำรายงานคอนเทนต์รายเดือนและผลิตงานคอนเทนต์ด้วย AI ทำงานบน Vercel และใช้ Supabase สำหรับเข้าสู่ระบบ

## เมนูในเว็บ

| กลุ่ม | หน้า | ใช้ทำอะไร |
|---|---|---|
| | เริ่มงาน | งานของเดือน เรียงตามลำดับที่ต้องทำ |
| ข้อมูล | แบรนด์ลูกค้า, นำข้อมูลเข้า, เลือกโพสต์ | ดึงโพสต์จาก Facebook หรือเปิดไฟล์สำรอง แล้วเลือกโพสต์ที่จะนับในรายงาน แต่ละแบรนด์เก็บข้อมูลแยกกัน |
| ผลลัพธ์ | สรุปเดือน, อันดับและเทียบเดือน, แพลตฟอร์ม, ภาพรวมรายปี | ดูตัวเลขและแนวโน้ม |
| สร้างคอนเทนต์ | ทำให้ทั้งไฟล์, ปฏิทินคอนเทนต์, คลังภาพอ้างอิง, วางแผนและเขียนบท, Mockup | คิดไอเดีย เขียนบท และทำภาพโพสต์ด้วย AI |
| ส่งงาน | รายงานลูกค้า, สไลด์และ Canva, สำรองข้อมูล | สร้าง PowerPoint, PDF, CSV และไฟล์สำรอง |

## ไฟล์หลัก

- `public/index.html` โครงหน้าเว็บและระบบรายงาน
- `public/shell.js` เมนู การเปลี่ยนหน้า แถบเดือน และหน้าเริ่มงาน
- `public/app.css` สีและรูปแบบของทั้งเว็บ
- `public/brands.js` แบรนด์และการแยกข้อมูลใน LocalStorage ตามแบรนด์
- `public/calendar.js` ปฏิทินคอนเทนต์ (สถานะตรงกับตาราง `content_calendar`)
- `public/insights.js` ร่างบทวิเคราะห์รายงานลูกค้าด้วย AI
- `public/refs.js` คลังภาพอ้างอิง (เก็บใน IndexedDB แยกตามแบรนด์ ไม่รวมในไฟล์สำรอง)
- `public/compose.js` จัดวางโพสต์ 15 แบบ 4 ขนาด (3 แบบแรก นิ้วแตะสินค้า, คำใหญ่กับสินค้า และคนใช้จริง ถูกทำให้ทุกโพสต์) และส่งออก PPTX แบบแยกชิ้น รายชื่อเลย์เอาต์กับฟอนต์ต้องตรงกับ `api/storyboard.js`
- `public/creator.js` ความรู้คนทำคอนเทนต์ที่ AI ใช้เบื้องหลัง ใช้ร่วมกันทั้งหน้าเว็บและ `api/storyboard.js` มีกฎตามขั้นที่ทำ ตัวเลือกตัวอย่างงาน และตัวตรวจข้อความที่ไม่ใช้โควตา AI
- `public/creator-library.js` คำอธิบายตัวอย่างงานจริง 75 ชิ้น ไม่เก็บภาพของเจ้าของงาน
- `public/creator-ui.js` แก้ข้อความที่ตรวจไม่ผ่านให้เอง แคปชัน และคำถามลูกค้า
- `public/auth.js` หน้าเข้าสู่ระบบด้วย Supabase Auth
- `public/autopilot.js` ใส่ไฟล์แผนครั้งเดียวแล้วทำทุกงาน ผลเก็บใน IndexedDB แยกตามแบรนด์ ทำต่อได้หลังปิดหน้า
- `public/cutout.js` ตัดพื้นหลังรูปสินค้าในเบราว์เซอร์ ใช้ได้กับพื้นสีเดียว รูปที่ตัดแล้วเก็บในคลังแบรนด์ (สูงสุด 4 รูปต่อแบรนด์)
- `public/theme.js` หาธีมสีของแต่ละแบรนด์จากไฟล์แผนและโลโก้ที่ค้นเจอ เก็บสีและโลโก้เป็นคลังกลาง (`mcis_brand_library_v1` อยู่ในไฟล์ Backup ด้วย) แบรนด์ที่มีแล้วไม่ค้นซ้ำ สีที่ตั้งไว้ในหน้าแบรนด์ลูกค้ามาก่อนเสมอ
- `public/studio.js`, `mockup.js` เครื่องมือสร้างคอนเทนต์ทีละงาน และอ่านไฟล์แผน
- `public/auto.js` โหมดอัตโนมัติรุ่นเดิม ปัจจุบันหน้าเว็บไม่ได้เรียกใช้
- `api/storyboard.js` งานข้อความด้วย AI (Gemini หรือ Claude)
- `api/image.js` สร้างภาพด้วย Cloudflare Workers AI ภาพหลักของโพสต์ใช้ FLUX.2 klein 9B วันละไม่เกิน 4 ภาพต่อเบราว์เซอร์ ที่เหลือใช้ 4B ซึ่งใช้โควตาน้อยกว่าราว 13 เท่า ถ้าตั้ง `CLOUDFLARE_IMAGE_MODEL` จะใช้รุ่นนั้นทุกภาพ
- `public/taste.js` จำแบบที่ชอบและไม่ชอบ ส่งให้ AI ใช้ตอนออกแบบและตรวจงาน
- `api/refs.js` ค้นภาพอ้างอิง และส่งภาพย่อผ่านเซิร์ฟเวอร์เฉพาะโฮสต์ที่กำหนด
- `supabase/migrations/001_v3_core.sql` ตารางสำหรับเก็บข้อมูลบนคลาวด์ (หน้าเว็บยังไม่ได้ใช้)

## ข้อจำกัดสำคัญ

1. ข้อมูลรายงานยังเก็บใน LocalStorage ของเบราว์เซอร์ ไม่ตามไปเครื่องอื่น ให้ดาวน์โหลด Backup JSON เก็บไว้เสมอ
2. การดึงข้อมูล Facebook ยังเรียกจาก Browser จึง **อย่าใส่ Page Access Token จริงในเว็บไซต์ที่เปิดให้บุคคลอื่นใช้** จนกว่าจะย้ายไป Backend
3. ตาราง `social_account_secrets` เข้าถึงได้ผ่าน Backend เท่านั้น
4. ห้ามนำ service role key, encryption key หรือ AI API key ไปไว้ใน HTML หรือส่งผ่าน endpoint สาธารณะ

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
6. เพิ่ม Environment Variables ตามตารางด้านล่าง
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
| `ALLOWED_EMAILS` | Backend: อีเมลที่ใช้ AI ได้ คั่นด้วย `,` | **ห้าม** |
| `GEMINI_MODEL`, `AI_MODEL` | Backend: เลือกรุ่น AI (ไม่บังคับ) | ไม่จำเป็น |
| `CF_ACCOUNT_ID`, `CF_API_TOKEN` | Backend: สร้างภาพ | **ห้าม** |
| `CLOUDFLARE_IMAGE_MODEL` | Backend: เลือกรุ่นสร้างภาพ (ไม่บังคับ) | ไม่จำเป็น |
| `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET` | Backend: ให้ Canva สร้างภาพและรับงานจากเว็บ ไม่บังคับ สร้างที่ canva.com/developers/apps เปิดสิทธิ์ `asset:write` กับ `design:content:write` และใส่ Redirect URL เป็น `https://โดเมนของเว็บ/api/canva` | **ห้าม** |
| `SERPAPI_API_KEY` | Backend: ค้นภาพอ้างอิงจาก Google Images ถ้าไม่มีหรือโควตาหมด หน้าเว็บจะค้นจาก Openverse ซึ่งไม่ต้องใช้คีย์ แต่จำกัดประมาณ 10 ครั้งต่อวัน | **ห้าม** |
| `SERPER_API_KEY`, `UNSPLASH_ACCESS_KEY`, `PIXABAY_API_KEY`, `PINTEREST_ACCESS_TOKEN` | Backend: แหล่งค้นภาพเสริม ไม่บังคับ | **ห้าม** |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend เท่านั้น | **ห้าม** |
| `TOKEN_ENCRYPTION_KEY` | Backend เท่านั้น | **ห้าม** |
| `GEMINI_API_KEY` | Backend เท่านั้น | **ห้าม** |
| `ANTHROPIC_API_KEY` | Backend เท่านั้น | **ห้าม** |

เมื่อเชื่อม Canva แล้ว หน้า Mockup ให้ Canva วาดโฆษณาทั้งใบ (`ready`) รวมตัวหนังสือไทย AI อ่านตัวสะกดเทียบกับข้อความจริง ถ้าผิดสองครั้งหรือตรวจไม่ได้จะกลับไปใช้ฉากที่เว็บวางข้อความเอง ตัวหนังสือของแบบนี้อยู่ในภาพ เมื่อส่งเข้า Canva เว็บสั่งแยกชิ้นให้เอง (Magic Layers ใช้เครดิต AI) และส่งภาพเต็มใบไปคู่กัน

## ลำดับพัฒนาถัดไป

1. บันทึกรายงานขึ้น Supabase และนำเข้า Backup JSON เดิม พร้อมทดสอบ RLS
2. ย้าย Facebook Graph API ไป Backend และเข้ารหัส Token
3. บันทึกผลงานและต้นทุน AI ต่อแบรนด์

## การทดสอบก่อนใช้งานจริง

- ทดสอบด้วยบัญชีผู้ใช้ 2 บัญชีและ 2 organizations เพื่อยืนยันว่าอ่านข้อมูลข้าม tenant ไม่ได้
- ทดสอบว่า anon user อ่านตารางลูกค้าไม่ได้
- ทดสอบว่า browser อ่าน `social_account_secrets` ไม่ได้
- ทดสอบ Backup/Restore ก่อนนำข้อมูลจริงเข้า Cloud

