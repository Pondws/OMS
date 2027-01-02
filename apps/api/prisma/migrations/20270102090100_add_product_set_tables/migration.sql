-- ไฟล์ที่ 2 จาก 2 ของเซ็ตสินค้า เพิ่มตารางเซ็ต ของที่เลือกในออเดอร์ และ order_item.set_id ไม่ลบอะไร และไม่แก้ข้อมูลเดิม
-- โค้ดเดิมใช้กับฐานข้อมูลที่รันแล้วได้ แต่ถ้ายังไม่รัน โค้ดใหม่จะแก้ออเดอร์เดิมไม่ได้ จึงต้องรันก่อนเปิดโค้ดใหม่

ALTER TABLE "order_item" ADD COLUMN "set_id" UUID;

CREATE TABLE "product_set" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "image_path" TEXT,
  "price" DECIMAL(12,2) NOT NULL,
  "status" "status" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),

  CONSTRAINT "product_set_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_set_group" (
  "id" UUID NOT NULL,
  "name" TEXT,
  "pick_count" INTEGER NOT NULL,
  "max_per_option" INTEGER,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "set_id" UUID NOT NULL,

  CONSTRAINT "product_set_group_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_set_option" (
  "group_id" UUID NOT NULL,
  "sku_id" UUID NOT NULL,
  "extra_price" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "default_quantity" INTEGER NOT NULL DEFAULT 0,
  "sort_order" INTEGER NOT NULL DEFAULT 0,

  CONSTRAINT "product_set_option_pkey" PRIMARY KEY ("group_id", "sku_id")
);

CREATE TABLE "order_item_component" (
  "id" UUID NOT NULL,
  "item_id" UUID NOT NULL,
  "sku_id" UUID NOT NULL,
  "group_name" TEXT,
  "name" TEXT NOT NULL,
  "variant_label" TEXT,
  "sku_code" TEXT NOT NULL,
  "list_price" DECIMAL(12,2) NOT NULL,
  "extra_price" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "quantity" INTEGER NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,

  CONSTRAINT "order_item_component_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "product_set_image_path_key" ON "product_set"("image_path");
CREATE UNIQUE INDEX "product_set_group_set_id_name_key" ON "product_set_group"("set_id", "name");
CREATE INDEX "product_set_option_sku_id_idx" ON "product_set_option"("sku_id");
CREATE INDEX "order_item_component_item_id_idx" ON "order_item_component"("item_id");
CREATE INDEX "order_item_component_sku_id_idx" ON "order_item_component"("sku_id");

ALTER TABLE "product_set_group" ADD CONSTRAINT "product_set_group_set_id_fkey" FOREIGN KEY ("set_id") REFERENCES "product_set"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_set_option" ADD CONSTRAINT "product_set_option_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "product_set_group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_set_option" ADD CONSTRAINT "product_set_option_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "product_sku"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_set_id_fkey" FOREIGN KEY ("set_id") REFERENCES "product_set"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "order_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "product_sku"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- กฎด้านล่างนี้ Prisma เขียนใน schema ไม่ได้

-- product_set: ชื่อที่ต่างแค่ตัวพิมพ์ถือว่าซ้ำ
ALTER TABLE "product_set" ADD CONSTRAINT "product_set_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "product_set" ADD CONSTRAINT "product_set_price_check" CHECK ("price" > 0);
CREATE UNIQUE INDEX "product_set_lower_name_key" ON "product_set"(lower("name")) WHERE "deleted_at" IS NULL;

-- product_set_group: max_per_option ว่างได้ แปลว่าเลือกแบบเดิมซ้ำได้ไม่จำกัด
ALTER TABLE "product_set_group" ADD CONSTRAINT "product_set_group_pick_count_check" CHECK ("pick_count" BETWEEN 1 AND 99);
ALTER TABLE "product_set_group" ADD CONSTRAINT "product_set_group_max_per_option_check" CHECK ("max_per_option" BETWEEN 1 AND "pick_count");

-- product_set_option
ALTER TABLE "product_set_option" ADD CONSTRAINT "product_set_option_extra_price_check" CHECK ("extra_price" >= 0);
ALTER TABLE "product_set_option" ADD CONSTRAINT "product_set_option_default_quantity_check" CHECK ("default_quantity" >= 0);

-- order_item: รายการเดิมเป็น SKU หรือ CUSTOM และ set_id ว่าง จึงผ่านกฎนี้ทุกแถว
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_set_id_check" CHECK (("type" = 'SET') = ("set_id" IS NOT NULL));

-- order_item_component
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_list_price_check" CHECK ("list_price" >= 0);
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_extra_price_check" CHECK ("extra_price" >= 0);
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_quantity_check" CHECK ("quantity" > 0);
