# OMS ร้านเค้ก

ระบบหลังร้านสำหรับร้านเค้ก ตอบและเขียนข้อความในหน้าจอเป็นภาษาไทย

- `apps/admin`: Next.js 16, React 19, Tailwind 4, shadcn แบบ Base UI (ไม่ใช่ Radix)
- `apps/api`: Express 5, Prisma 7, PostgreSQL, Better Auth, Supabase Storage
- แต่ละแอปมี `package.json` และ `node_modules` ของตัวเอง ไม่ใช่ npm workspace
- `package.json` ที่ root มีไว้สำหรับ Prettier, husky และ lint-staged เท่านั้น

## งานตอนนี้

ทำตาม `docs/plans/README.md` ทีละเฟสตามลำดับ เริ่มจากดีไซน์พื้นฐาน (`docs/plans/design-foundation.md`)
เฟสที่ยังไม่มีแผน ให้เขียนแผนและรอฉันตกลงก่อนแก้โค้ด
ยังไม่เริ่มโมดูลใหม่ (ลูกค้าและออเดอร์) จนกว่าเฟส 1–4 จะเสร็จ

## กติกา

- แยก branch จาก `dev` ทุก PR ห้าม commit ลง `dev` ตรง ๆ
- title ของ PR เป็นภาษาอังกฤษทุกครั้ง ส่วนเนื้อหาเป็นภาษาไทย
- ทำเฉพาะสิ่งที่อยู่ใน PR นั้น เจอเรื่องอื่นให้จดไว้ในสรุป อย่าแก้ปนกัน
- เสนอแผนก่อนแก้ และหยุดให้ฉันรีวิวเมื่อจบแต่ละ PR
- ห้ามรัน migration เอง สร้างไฟล์ SQL แล้วให้ฉันตรวจก่อน ห้ามแก้ migration เก่า
- เปลี่ยนรูปแบบ API ต้องแก้ `apps/admin` ใน PR เดียวกัน
- ห้ามเดาค่าใน `.env` ดูชื่อตัวแปรได้จาก `.env.example`

## การตั้งชื่อ (ไฟล์ใหม่ และไฟล์เดิมหลัง PR 6)

- ไฟล์และโฟลเดอร์เป็น kebab-case, component เป็น PascalCase
- โค้ดของโมดูลอยู่ใน `features/<module>` ใช้ร่วมกันหลายโมดูลอยู่ใน `components/shared`
- `components/` ห้าม import จาก `features/`
- PostgreSQL (ตาราง คอลัมน์ enum index) เป็น snake_case, Prisma model เป็น PascalCase, Prisma field เป็น camelCase เชื่อมด้วย `@map` และ `@@map`
- TypeScript: ตัวแปรเป็น camelCase, Class/Type/Interface เป็น PascalCase
- ใช้ `Id` ไม่ใช้ `ID` ในชื่อตัวแปรและฟังก์ชัน เช่น `getById` ส่วนข้อความบนหน้าจอใช้ "ID" ได้

## Comment

- เขียน comment เฉพาะเหตุผลหรือข้อจำกัดที่อ่านจากโค้ดไม่ออก และ logic ที่ซับซ้อน
- ไม่เล่าซ้ำว่าโค้ดทำอะไร และไม่ใส่เส้นแบ่งส่วน

## Format

- ใช้ Prettier ที่ root ตั้งค่าใน `.prettierrc.json` ห้ามลงหรือตั้งค่าแยกในแต่ละแอป
- hook ก่อน commit จัด format ไฟล์ที่ commit ให้เอง ห้ามข้ามด้วย `--no-verify`
- clone ใหม่ต้องรัน `npm install` ที่ root ก่อน hook ถึงจะทำงาน
- ไฟล์ข้อความทุกไฟล์ใช้ LF

## ก่อนบอกว่าเสร็จ

- root: `npm run format:check`
- admin: `npm --prefix apps/admin run typecheck`, `lint`, `test`, `build`
- api: `npm --prefix apps/api run typecheck`, `test`
- บอกผลจริงทุกคำสั่ง ถ้ามีข้อไหนไม่ผ่านหรือไม่ได้รัน ให้บอกตรง ๆ
- ผ่านครบแล้วให้ commit, push และเปิด PR เข้า `dev` ได้เลย ไม่ต้องถามก่อน ถ้ามีข้อไหนไม่ผ่าน ห้ามเปิด PR ให้แก้หรือแจ้งฉันก่อน
- ห้าม merge เอง ฉันรีวิวและ merge ใน PR
- CI (`.github/workflows/ci.yml`) ต้องผ่านทั้ง 3 งานก่อน merge

## สเปก UI

เริ่มที่ `docs/ui-design/oms/00-overview.md` อ่านเฉพาะไฟล์ของโมดูลที่กำลังทำ
ตอนนี้ทำเฉพาะจอ desktop ยังไม่ต้องทำ responsive แม้สเปกจะเขียนไว้ และไม่ต้องรื้อส่วนที่รองรับอยู่แล้ว

## ปัญหาที่เจอแต่ยังไม่ได้แก้
- ถ้าเล็กและอยู่ในขอบเขตงาน ให้แก้เลย
- ถ้าไม่แก้ ให้บันทึกใน docs/known-issues.md โดยระบุ:
  วันที่, ไฟล์และชื่อฟังก์ชัน, อาการ, หลักฐานหรือวิธีทำซ้ำ,
  ความรุนแรง, เหตุผลที่ยังไม่แก้, แนวทางแก้
- เช็กก่อนว่ามีรายการเดิมอยู่แล้วหรือไม่
- เมื่อแก้เสร็จ ให้ลบรายการนั้นใน commit เดียวกัน