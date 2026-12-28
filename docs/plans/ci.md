# แผนเพิ่ม CI

แยก branch `ci/github-actions` หลังแผน refactor (`docs/refactor/plan.md`) จบ และทำก่อนเริ่มดีไซน์ใหม่หรือโมดูลใหม่
ใช้ GitHub Actions ตรวจชุดเดียวกับ "ก่อนบอกว่าเสร็จ" ใน `CLAUDE.md` ยังไม่รวมการ deploy

- [x] สร้าง `.github/workflows/ci.yml` รันเมื่อเปิดหรืออัปเดต PR และเมื่อ push เข้า `dev` กับ `main`
      ถ้า push ซ้ำใน PR เดิมให้ยกเลิกรอบเก่า และให้สิทธิ์แค่อ่าน repo (`contents: read`)
- [x] กำหนดเวอร์ชัน Node ที่เดียวให้เครื่องผู้พัฒนาและ CI ใช้ตรงกัน เพราะตอนนี้ repo ยังไม่ได้ระบุไว้
- [x] แยกเป็น 3 งานที่รันพร้อมกัน ทุกงานใช้ `npm ci` และ cache ของ npm
  - root: `format:check`
  - admin: `typecheck`, `lint`, `test`, `build`
    ต้องสร้างไฟล์ type ของ Next.js ก่อน `typecheck` และตั้ง `NEXT_PUBLIC_SUPABASE_URL` เป็นค่าจำลอง เพราะ `next.config.ts` อ่านค่านี้
  - api: `npx prisma generate`, `typecheck`, `npm run test:db`, `test`
    ใช้ PostgreSQL แบบ service container เวอร์ชันเดียวกับ `compose.yaml` และฐานข้อมูล `oms_test`
- [x] ใช้ค่าจำลองทั้งหมด ห้ามใส่ค่าจริงของ Supabase หรือฐานข้อมูลที่ใช้งานจริงใน CI
- [x] ตั้ง branch protection ของ `dev` และ `main` ให้ merge ได้เมื่อ CI ผ่าน (ผู้ใช้ตั้งเองใน GitHub)
- [x] เพิ่มใน `CLAUDE.md` ว่า CI ต้องผ่านก่อน merge

เสร็จเมื่อ: PR ที่ถูกต้องผ่านทั้ง 3 งาน และ PR ทดลองที่จงใจให้เทสต์พังถูกกัน merge
