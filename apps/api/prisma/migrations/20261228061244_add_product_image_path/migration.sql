-- เพิ่ม path ของรูปสินค้า โดยตัดค่าจาก url เดิม คอลัมน์ url ยังอยู่เหมือนเดิม
ALTER TABLE "ProductImage" ADD COLUMN "path" TEXT;

-- url ที่ไม่ได้อยู่ใน bucket images หรือมีอักขระที่ถูกเข้ารหัส (%) จะได้ค่าว่าง
UPDATE "ProductImage"
SET "path" = substring("url" from '/storage/v1/object/public/images/([^?#%]+)$');

-- ถ้ายังมีแถวที่ path ว่าง คำสั่งนี้จะล้มเหลวและ migration จะหยุด
ALTER TABLE "ProductImage" ALTER COLUMN "path" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ProductImage_path_key" ON "ProductImage"("path");
