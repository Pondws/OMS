# API

- โมดูลต้นแบบคือ `src/modules/inventory` เขียนโมดูลอื่นให้เป็นแบบเดียวกัน
- ลำดับชั้น: route → `validate()` → controller → service → Prisma
- ทุก route ต้องผ่าน `authenticate`
- error ที่ผู้ใช้ควรเห็นใช้ `AppError(status, ข้อความไทย)` ห้ามใช้ `throw new Error`
- ไม่ต้องใช้ `try/catch` หรือ `asyncHandler` ใน controller เพราะ Express 5 ส่ง error ต่อให้ `errorHandler` เอง
- รูปแบบคำตอบ: รายการ `{ data, meta }` รายตัว `{ data }`
- แก้สต็อกต้องอยู่ใน transaction ล็อกแถว และบันทึก `StockMovement` เสมอ
- ราคาเป็น `Decimal` ห้ามคำนวณด้วย number
- หลังแก้ `schema.prisma` ให้รัน `npx prisma generate`
- เทสต์ใช้ฐานข้อมูล `oms_test` แยกจากของจริง ครั้งแรกหรือหลังมี migration ใหม่ ให้ผู้ใช้รัน `npm run test:db` ก่อน `npm test`
