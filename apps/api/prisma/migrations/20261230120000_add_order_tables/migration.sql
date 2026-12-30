-- เพิ่มตารางลูกค้า ออเดอร์ และการเงิน กับ stock_movement.order_id ไม่ลบอะไร และไม่แก้ข้อมูลเดิม
-- โค้ดที่มากับ migration นี้ยังไม่ใช้ของใหม่ ระบบจึงทำงานได้ทั้งก่อนและหลังรัน แต่ต้องรันก่อนรันเทสต์ และก่อนเปิดโค้ดของ PR ถัดไป
-- created_by_id และ checked_by_id ไม่มี foreign key เหมือน stock_movement
-- "order" เป็นคำสงวน ต้องใส่เครื่องหมายคำพูดเสมอ

CREATE TYPE "order_status" AS ENUM ('PENDING', 'CONFIRMED', 'IN_PRODUCTION', 'READY', 'COMPLETED', 'CANCELLED');
CREATE TYPE "order_channel" AS ENUM ('STORE', 'PHONE', 'LINE', 'FACEBOOK', 'INSTAGRAM', 'OTHER');
CREATE TYPE "order_fulfillment" AS ENUM ('PICKUP', 'DELIVERY');
CREATE TYPE "order_item_type" AS ENUM ('SKU', 'CUSTOM');
CREATE TYPE "order_activity_type" AS ENUM ('CREATED', 'NOTE', 'STATUS_CHANGED', 'EDITED', 'STOCK_SKIPPED', 'PAYMENT_RECEIVED', 'PAYMENT_CONFIRMED', 'PAYMENT_REJECTED', 'PAYMENT_REFUNDED', 'PAYMENT_VOIDED');
CREATE TYPE "payment_kind" AS ENUM ('RECEIPT', 'REFUND');
CREATE TYPE "payment_method" AS ENUM ('CASH', 'TRANSFER');
CREATE TYPE "payment_status" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'VOIDED');

ALTER TABLE "stock_movement" ADD COLUMN "order_id" UUID;

CREATE TABLE "customer" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT,
  "email" TEXT,
  "allergies" TEXT,
  "note" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),

  CONSTRAINT "customer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "customer_address" (
  "id" UUID NOT NULL,
  "label" TEXT,
  "recipient_name" TEXT NOT NULL,
  "recipient_phone" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "postal_code" TEXT,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "customer_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "customer_address_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order" (
  "id" UUID NOT NULL,
  "number" SERIAL NOT NULL,
  "request_id" UUID NOT NULL,
  "status" "order_status" NOT NULL DEFAULT 'PENDING',
  "channel" "order_channel" NOT NULL,
  "customer_id" UUID,
  "customer_name" TEXT,
  "customer_phone" TEXT,
  "fulfillment" "order_fulfillment" NOT NULL,
  "due_at" TIMESTAMP(3) NOT NULL,
  "recipient_name" TEXT,
  "recipient_phone" TEXT,
  "address" TEXT,
  "postal_code" TEXT,
  "items_total" DECIMAL(12,2) NOT NULL,
  "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "discount_reason" TEXT,
  "delivery_fee" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "total" DECIMAL(12,2) NOT NULL,
  "received_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "refunded_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "allergy_note" TEXT,
  "instructions" TEXT,
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "order_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_item" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "type" "order_item_type" NOT NULL,
  "sku_id" UUID,
  "name" TEXT NOT NULL,
  "variant_label" TEXT,
  "sku_code" TEXT,
  "details" TEXT,
  "cake_message" TEXT,
  "unit_price" DECIMAL(12,2) NOT NULL,
  "quantity" INTEGER NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "order_item_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_item_image" (
  "id" UUID NOT NULL,
  "path" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "item_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "order_item_image_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_activity" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "type" "order_activity_type" NOT NULL,
  "from_status" "order_status",
  "to_status" "order_status",
  "note" TEXT,
  "payment_id" UUID,
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "order_activity_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment" (
  "id" UUID NOT NULL,
  "request_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "kind" "payment_kind" NOT NULL,
  "method" "payment_method" NOT NULL,
  "status" "payment_status" NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "slip_path" TEXT,
  "reason" TEXT,
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checked_by_id" UUID,
  "checked_at" TIMESTAMP(3),

  CONSTRAINT "payment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "customer_address_customer_id_idx" ON "customer_address"("customer_id");
CREATE UNIQUE INDEX "order_number_key" ON "order"("number");
CREATE UNIQUE INDEX "order_request_id_key" ON "order"("request_id");
CREATE INDEX "order_status_due_at_idx" ON "order"("status", "due_at");
CREATE INDEX "order_customer_id_idx" ON "order"("customer_id");
CREATE INDEX "order_item_order_id_idx" ON "order_item"("order_id");
CREATE INDEX "order_item_sku_id_idx" ON "order_item"("sku_id");
CREATE UNIQUE INDEX "order_item_image_path_key" ON "order_item_image"("path");
CREATE INDEX "order_item_image_item_id_idx" ON "order_item_image"("item_id");
CREATE INDEX "order_activity_order_id_created_at_idx" ON "order_activity"("order_id", "created_at");
CREATE INDEX "order_activity_payment_id_idx" ON "order_activity"("payment_id");
CREATE UNIQUE INDEX "payment_request_id_key" ON "payment"("request_id");
CREATE INDEX "payment_status_created_at_idx" ON "payment"("status", "created_at");
CREATE INDEX "payment_order_id_idx" ON "payment"("order_id");
CREATE INDEX "stock_movement_order_id_idx" ON "stock_movement"("order_id");

ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "customer_address" ADD CONSTRAINT "customer_address_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order" ADD CONSTRAINT "order_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "product_sku"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "order_item_image" ADD CONSTRAINT "order_item_image_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "order_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order_activity" ADD CONSTRAINT "order_activity_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order_activity" ADD CONSTRAINT "order_activity_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment" ADD CONSTRAINT "payment_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ต้องตั้ง START ด้วย ไม่ใช่แค่ RESTART เพื่อให้ TRUNCATE … RESTART IDENTITY กลับมาที่ 1001
ALTER SEQUENCE "order_number_seq" START WITH 1001 RESTART WITH 1001;

-- CHECK ผ่านเมื่อผลเป็น NULL กฎที่ห้ามว่างจึงต้องเช็ก NULL ตรง ๆ

-- customer
ALTER TABLE "customer" ADD CONSTRAINT "customer_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "customer" ADD CONSTRAINT "customer_phone_check" CHECK ("phone" ~ '^[0-9]{9,10}$');
ALTER TABLE "customer" ADD CONSTRAINT "customer_phone_required_check" CHECK ("phone" IS NOT NULL OR "deleted_at" IS NOT NULL);
CREATE UNIQUE INDEX "customer_phone_key" ON "customer"("phone") WHERE "deleted_at" IS NULL;

-- customer_address
CREATE UNIQUE INDEX "customer_address_default_key" ON "customer_address"("customer_id") WHERE "is_default";

-- order: ไม่ตรวจรูปแบบเบอร์ เพราะลบลูกค้าแล้วช่องที่บังคับจะเป็น "ลบแล้ว"
ALTER TABLE "order" ADD CONSTRAINT "order_delivery_check" CHECK (
  "fulfillment" <> 'DELIVERY'
  OR (
    COALESCE(btrim("recipient_name"), '') <> ''
    AND COALESCE(btrim("recipient_phone"), '') <> ''
    AND COALESCE(btrim("address"), '') <> ''
  )
);
-- items_total, total และ received_amount ติดลบไม่ได้ตามกฎเหล่านี้อยู่แล้ว
ALTER TABLE "order" ADD CONSTRAINT "order_discount_check" CHECK ("discount" >= 0 AND "discount" <= "items_total");
ALTER TABLE "order" ADD CONSTRAINT "order_delivery_fee_check" CHECK ("delivery_fee" >= 0);
ALTER TABLE "order" ADD CONSTRAINT "order_total_check" CHECK ("total" = "items_total" - "discount" + "delivery_fee");
ALTER TABLE "order" ADD CONSTRAINT "order_refunded_amount_check" CHECK ("refunded_amount" >= 0 AND "refunded_amount" <= "received_amount");

-- order_item
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_sku_id_check" CHECK (("type" = 'SKU') = ("sku_id" IS NOT NULL));
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_unit_price_check" CHECK ("unit_price" >= 0);
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_quantity_check" CHECK ("quantity" > 0);

-- payment
ALTER TABLE "payment" ADD CONSTRAINT "payment_amount_check" CHECK ("amount" > 0);
