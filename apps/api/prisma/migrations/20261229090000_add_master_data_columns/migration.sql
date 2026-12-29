-- เพิ่มคอลัมน์ของหมวดหมู่ แท็ก และคุณลักษณะ ไม่ลบอะไร และแก้ข้อมูลเดิมแค่ sort_order ของหมวดหมู่
-- โค้ดเดิมใช้กับฐานข้อมูลที่รันแล้วได้ แต่ถ้ายังไม่รัน โค้ดใหม่จะสร้าง แก้ และลบข้อมูลในตารางเหล่านี้ไม่ได้หลายกรณี จึงต้องรันก่อนเปิดโค้ดใหม่

-- product_category
ALTER TABLE "product_category"
  ADD COLUMN "slug" TEXT,
  ADD COLUMN "image_path" TEXT,
  ADD COLUMN "parent_id" UUID,
  ADD COLUMN "sort_order" INTEGER NOT NULL DEFAULT 0;

-- ลำดับ 1, 2, 3, … จากเก่าไปใหม่ เวลาเท่ากันใช้ id ตัดสิน และไม่แตะ updated_at เพราะไม่มีใครแก้ข้อมูล
UPDATE "product_category" AS category
SET "sort_order" = ranked."new_sort_order"
FROM (
  SELECT "id", row_number() OVER (ORDER BY "created_at", "id") AS "new_sort_order"
  FROM "product_category"
) AS ranked
WHERE category."id" = ranked."id";

ALTER TABLE "product_category" ADD CONSTRAINT "product_category_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "product_category" ADD CONSTRAINT "product_category_image_path_check" CHECK ("image_path" ~ '^product-categories/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$');
ALTER TABLE "product_category" ADD CONSTRAINT "product_category_parent_id_check" CHECK ("parent_id" <> "id");
ALTER TABLE "product_category" ADD CONSTRAINT "product_category_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "product_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- product_tag
ALTER TABLE "product_tag"
  ADD COLUMN "color" TEXT NOT NULL DEFAULT '#ECEBE7',
  ADD COLUMN "description" TEXT;

ALTER TABLE "product_tag" ADD CONSTRAINT "product_tag_color_check" CHECK ("color" ~ '^#[0-9A-Fa-f]{6}$');
ALTER TABLE "product_tag" ADD CONSTRAINT "product_tag_description_check" CHECK (char_length("description") <= 120);

-- variant_attribute และ variant_option
ALTER TABLE "variant_attribute" ADD COLUMN "code" TEXT;
ALTER TABLE "variant_option" ADD COLUMN "code" TEXT;

ALTER TABLE "variant_attribute" ADD CONSTRAINT "variant_attribute_code_check" CHECK ("code" ~ '^[A-Z0-9_]{1,20}$');
ALTER TABLE "variant_option" ADD CONSTRAINT "variant_option_code_check" CHECK ("code" ~ '^[A-Z0-9]{1,10}$');

-- slug และ code ไม่ต้องใช้ lower() เพราะ CHECK บังคับตัวพิมพ์แบบเดียวอยู่แล้ว ส่วนค่าว่าง (NULL) ซ้ำกันได้
CREATE UNIQUE INDEX "product_category_slug_key" ON "product_category"("slug");
CREATE INDEX "product_category_parent_id_idx" ON "product_category"("parent_id");
CREATE UNIQUE INDEX "variant_attribute_code_key" ON "variant_attribute"("code");
CREATE UNIQUE INDEX "variant_option_attribute_id_code_key" ON "variant_option"("attribute_id", "code");
