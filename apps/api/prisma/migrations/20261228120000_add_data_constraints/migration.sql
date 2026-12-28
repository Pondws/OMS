-- เพิ่มข้อจำกัดอย่างเดียว ไม่แก้หรือลบข้อมูล ถ้ามีแถวที่ผิดกฎ migration จะล้มเหลวและไม่มีอะไรเปลี่ยน
-- ตรวจข้อมูลก่อนด้วย scripts/find-invalid-data.sql

-- ชื่อและรหัสต้องไม่ว่าง
ALTER TABLE "product_category" ADD CONSTRAINT "product_category_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "product_tag" ADD CONSTRAINT "product_tag_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "variant_attribute" ADD CONSTRAINT "variant_attribute_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "variant_option" ADD CONSTRAINT "variant_option_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "product" ADD CONSTRAINT "product_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "product_sku" ADD CONSTRAINT "product_sku_sku_check" CHECK (btrim("sku") <> '');

-- สต็อกและราคา
ALTER TABLE "product_sku" ADD CONSTRAINT "product_sku_stock_check" CHECK ("stock" >= 0);
ALTER TABLE "product_sku" ADD CONSTRAINT "product_sku_price_check" CHECK ("price" > 0);
ALTER TABLE "product_sku" ADD CONSTRAINT "product_sku_compare_at_price_check" CHECK ("compare_at_price" > "price");

-- รูปแบบของสี, slug และ path ของรูป
ALTER TABLE "variant_option" ADD CONSTRAINT "variant_option_color_hex_check" CHECK ("color_hex" ~ '^#[0-9A-Fa-f]{6}$');
ALTER TABLE "product" ADD CONSTRAINT "product_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "product_image" ADD CONSTRAINT "product_image_path_check" CHECK ("path" ~ '^products/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$');

-- ชื่อและรหัสที่ต่างแค่ตัวพิมพ์ถือว่าซ้ำ
CREATE UNIQUE INDEX "product_category_lower_name_key" ON "product_category" (lower("name"));
CREATE UNIQUE INDEX "product_tag_lower_name_key" ON "product_tag" (lower("name"));
CREATE UNIQUE INDEX "variant_attribute_lower_name_key" ON "variant_attribute" (lower("name"));
CREATE UNIQUE INDEX "variant_option_attribute_id_lower_name_key" ON "variant_option" ("attribute_id", lower("name"));
CREATE UNIQUE INDEX "product_sku_lower_sku_key" ON "product_sku" (lower("sku"));

-- unique เดิมไม่กันลำดับซ้ำของรูปหลัก เพราะ group_id เป็น null
CREATE UNIQUE INDEX "product_image_main_sort_order_key" ON "product_image" ("product_id", "sort_order") WHERE "group_id" IS NULL;
