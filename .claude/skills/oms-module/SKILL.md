---
name: oms-module
description: สร้างหรือปรับโมดูลของ OMS ตามสเปก เช่น หมวดหมู่ ออเดอร์ การผลิต ใช้หลังจบแผน refactor แล้ว
disable-model-invocation: true
---

โมดูลที่จะทำ: $ARGUMENTS

1. อ่านสเปกของโมดูลใน `docs/ui-design/oms/` และตารางของหน้านั้นใน `20-interaction-specifications.md` ข้อมูลหลักสินค้าอยู่ใน `product-master-data/`
2. สรุปสิ่งที่โค้ดยังขาดและ field ที่ต้องเพิ่มในฐานข้อมูล แล้วรอฉันตกลงก่อนแก้
3. API: schema, select, service, controller, route พร้อมเทสต์
4. Admin: วางใน `features/<module>` ใช้ component เดิมก่อนสร้างใหม่
5. ทำให้ครบทุกสถานะ: กำลังโหลด ว่าง ค้นไม่พบ ผิดพลาด ไม่มีสิทธิ์ และหน้าจอมือถือ
6. รันคำสั่งตรวจใน `CLAUDE.md` แล้วสรุปสิ่งที่ต่างจากสเปก
