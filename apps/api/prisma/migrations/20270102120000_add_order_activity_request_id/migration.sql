-- เพิ่มรหัสคำขอในประวัติออเดอร์ เพื่อให้ส่งบันทึกภายในซ้ำแล้วได้รายการเดิม ไม่ลบอะไร และไม่แก้ข้อมูลเดิม
-- แถวเดิมเป็น NULL ทั้งหมด ซึ่ง unique index ยอมให้ซ้ำได้
-- โค้ดเดิมใช้กับฐานข้อมูลที่รันแล้วได้ แต่ถ้ายังไม่รัน โค้ดใหม่จะเพิ่มบันทึกภายในไม่ได้ จึงต้องรันก่อนเปิดโค้ดใหม่
ALTER TABLE "order_activity" ADD COLUMN "request_id" UUID;

CREATE UNIQUE INDEX "order_activity_request_id_key" ON "order_activity"("request_id");
