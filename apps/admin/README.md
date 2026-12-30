# OMS admin

หน้าเว็บหลังร้านของร้านเค้ก ใช้ Next.js 16, React 19, Tailwind 4 และ shadcn แบบ Base UI

## เริ่มใช้งาน

1. รัน `npm install` ที่ root ของ repo เพื่อให้ hook ก่อน commit ทำงาน
2. รัน `npm install` ใน `apps/admin`
3. คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่าให้ครบ
4. เปิด API ใน `apps/api` ด้วย `npm run dev`
5. รัน `npm run dev` ใน `apps/admin` แล้วเปิด http://localhost:3000

สมัครบัญชีผ่านหน้าเว็บไม่ได้ ให้สร้างด้วย `npm run user:create` ใน `apps/api` และต้องระบุ `--role`

## คำสั่ง

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npm run dev` | เปิดระหว่างพัฒนา |
| `npm run typecheck` | ตรวจ type |
| `npm run lint` | ตรวจ ESLint |
| `npm test` | รันเทสต์ |
| `npm run build` | build สำหรับ production |

จัด format ด้วย `npm run format` ที่ root

## โครงสร้าง

| โฟลเดอร์ | เก็บอะไร |
|---|---|
| `src/app` | หน้าและ layout |
| `src/features/<module>` | โค้ดของแต่ละโมดูล |
| `src/components/shared` | component ที่หลายโมดูลใช้ร่วมกัน |
| `src/components/layout` | แถบเมนูและส่วนหัวของหน้า |
| `src/components/ui` | component จาก shadcn |
| `src/hooks`, `src/lib` | hook และฟังก์ชันที่ใช้ร่วมกัน |

`components/` ห้าม import จาก `features/` กติกาอื่นอยู่ใน `CLAUDE.md` ที่ root
