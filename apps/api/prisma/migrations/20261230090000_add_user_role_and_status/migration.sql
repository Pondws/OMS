-- เพิ่ม role และสถานะบัญชี ไม่ลบอะไร บัญชีเดิมทุกบัญชีเป็น STAFF และ ACTIVE
-- โค้ดเดิมใช้กับฐานข้อมูลที่รันแล้วได้ แต่ถ้ายังไม่รัน โค้ดใหม่จะล็อกอินไม่ได้ จึงต้องรันก่อนเปิดโค้ดใหม่
-- หลังรันแล้วให้ตั้งแอดมินคนแรก: npm run user:set-role -- --email you@example.com --role admin

CREATE TYPE "user_role" AS ENUM ('ADMIN', 'MANAGER', 'STAFF', 'KITCHEN');

ALTER TABLE "user"
  ADD COLUMN "role" "user_role" NOT NULL DEFAULT 'STAFF',
  ADD COLUMN "status" "status" NOT NULL DEFAULT 'ACTIVE';
