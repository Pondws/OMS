-- ไฟล์ที่ 1 จาก 2 ของเซ็ตสินค้า เพิ่มค่า enum อย่างเดียว ไม่แก้ข้อมูลเดิม
-- ต้องแยกไฟล์ เพราะ PostgreSQL ใช้ค่าที่เพิ่งเพิ่มใน transaction เดียวกันไม่ได้ และไฟล์ที่ 2 ใช้ค่านี้ใน CHECK
ALTER TYPE "order_item_type" ADD VALUE 'SET';
