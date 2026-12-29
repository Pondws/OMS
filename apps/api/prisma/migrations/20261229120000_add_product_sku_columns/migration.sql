-- เพิ่มคอลัมน์สำหรับแก้ไขสินค้า ไม่ลบอะไร และแก้ข้อมูลเดิมแค่ sort_order ของ SKU
-- โค้ดเดิมใช้กับฐานข้อมูลที่รันแล้วได้ แต่ถ้ายังไม่รัน โค้ดใหม่จะสร้างสินค้าและดูสต็อกไม่ได้ จึงต้องรันก่อนเปิดโค้ดใหม่

-- product_sku: มี deleted_at = ลบแล้ว แถวต้องอยู่ต่อเพราะประวัติสต็อกถูกลบตาม SKU (cascade)
ALTER TABLE "product_sku"
  ADD COLUMN "deleted_at" TIMESTAMP(3),
  ADD COLUMN "sort_order" INTEGER NOT NULL DEFAULT 0;

-- ลำดับ 0, 1, 2, … ในแต่ละสินค้า ตามรหัส SKU ซึ่งไม่ซ้ำกัน ลำดับจึงแน่นอน
UPDATE "product_sku" AS sku
SET "sort_order" = ranked."new_sort_order"
FROM (
  SELECT "id", row_number() OVER (PARTITION BY "product_id" ORDER BY "sku") - 1 AS "new_sort_order"
  FROM "product_sku"
) AS ranked
WHERE sku."id" = ranked."id";

-- product
ALTER TABLE "product" ADD COLUMN "sku_prefix" TEXT;
ALTER TABLE "product" ADD CONSTRAINT "product_sku_prefix_check" CHECK ("sku_prefix" ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$' AND char_length("sku_prefix") <= 20);
