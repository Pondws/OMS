-- เปลี่ยนชื่อเป็น snake_case อย่างเดียว ไม่ลบหรือสร้างตาราง คอลัมน์ หรือข้อมูล
-- โค้ดเวอร์ชันเก่าใช้กับชื่อใหม่ไม่ได้ ต้องหยุด API ก่อนรัน แล้วเปิดเวอร์ชันใหม่ต่อทันที

-- Enum
ALTER TYPE "ProductVariantType" RENAME TO "variant_attribute_type";
ALTER TYPE "Status" RENAME TO "status";
ALTER TYPE "StockMovementReason" RENAME TO "stock_movement_reason";

-- ตาราง
ALTER TABLE "ProductTag" RENAME TO "product_tag";
ALTER TABLE "ProductCategory" RENAME TO "product_category";
ALTER TABLE "ProductVariant" RENAME TO "variant_attribute";
ALTER TABLE "Variant" RENAME TO "variant_option";
ALTER TABLE "Product" RENAME TO "product";
ALTER TABLE "ProductOption" RENAME TO "product_attribute";
ALTER TABLE "ProductSku" RENAME TO "product_sku";
ALTER TABLE "ProductSkuValue" RENAME TO "product_sku_value";
ALTER TABLE "ProductImage" RENAME TO "product_image";
ALTER TABLE "ProductImageGroup" RENAME TO "product_image_group";
ALTER TABLE "ProductImageGroupValue" RENAME TO "product_image_group_value";
ALTER TABLE "StockMovement" RENAME TO "stock_movement";
ALTER TABLE "_ProductToProductTag" RENAME TO "_product_to_product_tag";

-- user
ALTER TABLE "user" RENAME COLUMN "emailVerified" TO "email_verified";
ALTER TABLE "user" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "user" RENAME COLUMN "updatedAt" TO "updated_at";

-- session
ALTER TABLE "session" RENAME COLUMN "expiresAt" TO "expires_at";
ALTER TABLE "session" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "session" RENAME COLUMN "updatedAt" TO "updated_at";
ALTER TABLE "session" RENAME COLUMN "ipAddress" TO "ip_address";
ALTER TABLE "session" RENAME COLUMN "userAgent" TO "user_agent";
ALTER TABLE "session" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "session" RENAME CONSTRAINT "session_userId_fkey" TO "session_user_id_fkey";
ALTER INDEX "session_userId_idx" RENAME TO "session_user_id_idx";

-- account
ALTER TABLE "account" RENAME COLUMN "accountId" TO "account_id";
ALTER TABLE "account" RENAME COLUMN "providerId" TO "provider_id";
ALTER TABLE "account" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "account" RENAME COLUMN "accessToken" TO "access_token";
ALTER TABLE "account" RENAME COLUMN "refreshToken" TO "refresh_token";
ALTER TABLE "account" RENAME COLUMN "idToken" TO "id_token";
ALTER TABLE "account" RENAME COLUMN "accessTokenExpiresAt" TO "access_token_expires_at";
ALTER TABLE "account" RENAME COLUMN "refreshTokenExpiresAt" TO "refresh_token_expires_at";
ALTER TABLE "account" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "account" RENAME COLUMN "updatedAt" TO "updated_at";
ALTER TABLE "account" RENAME CONSTRAINT "account_userId_fkey" TO "account_user_id_fkey";
ALTER INDEX "account_userId_idx" RENAME TO "account_user_id_idx";

-- verification
ALTER TABLE "verification" RENAME COLUMN "expiresAt" TO "expires_at";
ALTER TABLE "verification" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "verification" RENAME COLUMN "updatedAt" TO "updated_at";

-- product_tag
ALTER TABLE "product_tag" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "product_tag" RENAME COLUMN "updatedAt" TO "updated_at";
ALTER TABLE "product_tag" RENAME CONSTRAINT "ProductTag_pkey" TO "product_tag_pkey";
ALTER INDEX "ProductTag_name_key" RENAME TO "product_tag_name_key";

-- product_category
ALTER TABLE "product_category" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "product_category" RENAME COLUMN "updatedAt" TO "updated_at";
ALTER TABLE "product_category" RENAME CONSTRAINT "ProductCategory_pkey" TO "product_category_pkey";
ALTER INDEX "ProductCategory_name_key" RENAME TO "product_category_name_key";

-- variant_attribute
ALTER TABLE "variant_attribute" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "variant_attribute" RENAME COLUMN "updatedAt" TO "updated_at";
ALTER TABLE "variant_attribute" RENAME CONSTRAINT "ProductVariant_pkey" TO "variant_attribute_pkey";
ALTER INDEX "ProductVariant_name_key" RENAME TO "variant_attribute_name_key";

-- variant_option
ALTER TABLE "variant_option" RENAME COLUMN "colorHex" TO "color_hex";
ALTER TABLE "variant_option" RENAME COLUMN "sortOrder" TO "sort_order";
ALTER TABLE "variant_option" RENAME COLUMN "productVariantId" TO "attribute_id";
ALTER TABLE "variant_option" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "variant_option" RENAME COLUMN "updatedAt" TO "updated_at";
ALTER TABLE "variant_option" RENAME CONSTRAINT "Variant_pkey" TO "variant_option_pkey";
ALTER TABLE "variant_option" RENAME CONSTRAINT "Variant_productVariantId_fkey" TO "variant_option_attribute_id_fkey";
ALTER INDEX "Variant_productVariantId_name_key" RENAME TO "variant_option_attribute_id_name_key";

-- product
ALTER TABLE "product" RENAME COLUMN "categoryId" TO "category_id";
ALTER TABLE "product" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "product" RENAME COLUMN "updatedAt" TO "updated_at";
ALTER TABLE "product" RENAME COLUMN "deletedAt" TO "deleted_at";
ALTER TABLE "product" RENAME CONSTRAINT "Product_pkey" TO "product_pkey";
ALTER TABLE "product" RENAME CONSTRAINT "Product_categoryId_fkey" TO "product_category_id_fkey";
ALTER INDEX "Product_slug_key" RENAME TO "product_slug_key";

-- product_attribute
ALTER TABLE "product_attribute" RENAME COLUMN "sortOrder" TO "sort_order";
ALTER TABLE "product_attribute" RENAME COLUMN "showImage" TO "show_image";
ALTER TABLE "product_attribute" RENAME COLUMN "productId" TO "product_id";
ALTER TABLE "product_attribute" RENAME COLUMN "productVariantId" TO "attribute_id";
ALTER TABLE "product_attribute" RENAME CONSTRAINT "ProductOption_pkey" TO "product_attribute_pkey";
ALTER TABLE "product_attribute" RENAME CONSTRAINT "ProductOption_productId_fkey" TO "product_attribute_product_id_fkey";
ALTER TABLE "product_attribute" RENAME CONSTRAINT "ProductOption_productVariantId_fkey" TO "product_attribute_attribute_id_fkey";
ALTER INDEX "ProductOption_productId_productVariantId_key" RENAME TO "product_attribute_product_id_attribute_id_key";

-- product_sku
ALTER TABLE "product_sku" RENAME COLUMN "productId" TO "product_id";
ALTER TABLE "product_sku" RENAME COLUMN "compareAtPrice" TO "compare_at_price";
ALTER TABLE "product_sku" RENAME COLUMN "weightGrams" TO "weight_grams";
ALTER TABLE "product_sku" RENAME COLUMN "lengthCm" TO "length_cm";
ALTER TABLE "product_sku" RENAME COLUMN "widthCm" TO "width_cm";
ALTER TABLE "product_sku" RENAME COLUMN "heightCm" TO "height_cm";
ALTER TABLE "product_sku" RENAME CONSTRAINT "ProductSku_pkey" TO "product_sku_pkey";
ALTER TABLE "product_sku" RENAME CONSTRAINT "ProductSku_productId_fkey" TO "product_sku_product_id_fkey";
ALTER INDEX "ProductSku_sku_key" RENAME TO "product_sku_sku_key";

-- product_sku_value
ALTER TABLE "product_sku_value" RENAME COLUMN "skuId" TO "sku_id";
ALTER TABLE "product_sku_value" RENAME COLUMN "variantId" TO "option_id";
ALTER TABLE "product_sku_value" RENAME CONSTRAINT "ProductSkuValue_pkey" TO "product_sku_value_pkey";
ALTER TABLE "product_sku_value" RENAME CONSTRAINT "ProductSkuValue_skuId_fkey" TO "product_sku_value_sku_id_fkey";
ALTER TABLE "product_sku_value" RENAME CONSTRAINT "ProductSkuValue_variantId_fkey" TO "product_sku_value_option_id_fkey";
ALTER INDEX "ProductSkuValue_variantId_idx" RENAME TO "product_sku_value_option_id_idx";

-- product_image
ALTER TABLE "product_image" RENAME COLUMN "sortOrder" TO "sort_order";
ALTER TABLE "product_image" RENAME COLUMN "productId" TO "product_id";
ALTER TABLE "product_image" RENAME COLUMN "groupId" TO "group_id";
ALTER TABLE "product_image" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "product_image" RENAME CONSTRAINT "ProductImage_pkey" TO "product_image_pkey";
ALTER TABLE "product_image" RENAME CONSTRAINT "ProductImage_productId_fkey" TO "product_image_product_id_fkey";
ALTER TABLE "product_image" RENAME CONSTRAINT "ProductImage_groupId_fkey" TO "product_image_group_id_fkey";
ALTER INDEX "ProductImage_path_key" RENAME TO "product_image_path_key";
ALTER INDEX "ProductImage_url_key" RENAME TO "product_image_url_key";
ALTER INDEX "ProductImage_productId_groupId_sortOrder_key" RENAME TO "product_image_product_id_group_id_sort_order_key";

-- product_image_group
ALTER TABLE "product_image_group" RENAME COLUMN "productId" TO "product_id";
ALTER TABLE "product_image_group" RENAME CONSTRAINT "ProductImageGroup_pkey" TO "product_image_group_pkey";
ALTER TABLE "product_image_group" RENAME CONSTRAINT "ProductImageGroup_productId_fkey" TO "product_image_group_product_id_fkey";
ALTER INDEX "ProductImageGroup_productId_idx" RENAME TO "product_image_group_product_id_idx";

-- product_image_group_value
ALTER TABLE "product_image_group_value" RENAME COLUMN "groupId" TO "group_id";
ALTER TABLE "product_image_group_value" RENAME COLUMN "variantId" TO "option_id";
ALTER TABLE "product_image_group_value" RENAME CONSTRAINT "ProductImageGroupValue_pkey" TO "product_image_group_value_pkey";
ALTER TABLE "product_image_group_value" RENAME CONSTRAINT "ProductImageGroupValue_groupId_fkey" TO "product_image_group_value_group_id_fkey";
ALTER TABLE "product_image_group_value" RENAME CONSTRAINT "ProductImageGroupValue_variantId_fkey" TO "product_image_group_value_option_id_fkey";
ALTER INDEX "ProductImageGroupValue_variantId_idx" RENAME TO "product_image_group_value_option_id_idx";

-- stock_movement
ALTER TABLE "stock_movement" RENAME COLUMN "skuId" TO "sku_id";
ALTER TABLE "stock_movement" RENAME COLUMN "stockAfter" TO "stock_after";
ALTER TABLE "stock_movement" RENAME COLUMN "createdById" TO "created_by_id";
ALTER TABLE "stock_movement" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "stock_movement" RENAME CONSTRAINT "StockMovement_pkey" TO "stock_movement_pkey";
ALTER TABLE "stock_movement" RENAME CONSTRAINT "StockMovement_skuId_fkey" TO "stock_movement_sku_id_fkey";
ALTER INDEX "StockMovement_skuId_createdAt_idx" RENAME TO "stock_movement_sku_id_created_at_idx";
ALTER INDEX "StockMovement_createdAt_idx" RENAME TO "stock_movement_created_at_idx";

-- _product_to_product_tag
ALTER TABLE "_product_to_product_tag" RENAME CONSTRAINT "_ProductToProductTag_AB_pkey" TO "_product_to_product_tag_AB_pkey";
ALTER TABLE "_product_to_product_tag" RENAME CONSTRAINT "_ProductToProductTag_A_fkey" TO "_product_to_product_tag_A_fkey";
ALTER TABLE "_product_to_product_tag" RENAME CONSTRAINT "_ProductToProductTag_B_fkey" TO "_product_to_product_tag_B_fkey";
ALTER INDEX "_ProductToProductTag_B_index" RENAME TO "_product_to_product_tag_B_index";
