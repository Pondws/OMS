-- หาข้อมูลเดิมที่ผิดกฎก่อนเพิ่มข้อจำกัดในฐานข้อมูล อ่านอย่างเดียว
-- ได้ 0 แถว = เพิ่มข้อจำกัดได้เลย

WITH names AS (
  SELECT 'product_category' AS table_name, id, name, '' AS scope FROM product_category
  UNION ALL SELECT 'product_tag', id, name, '' FROM product_tag
  UNION ALL SELECT 'variant_attribute', id, name, '' FROM variant_attribute
  UNION ALL SELECT 'variant_option', id, name, attribute_id::text FROM variant_option
  UNION ALL SELECT 'product_sku', id, sku, '' FROM product_sku
),
duplicate_names AS (
  SELECT *, count(*) OVER (PARTITION BY table_name, scope, lower(name)) AS total FROM names
),
main_images AS (
  SELECT *, count(*) OVER (PARTITION BY product_id, sort_order) AS total
  FROM product_image
  WHERE group_id IS NULL
)
SELECT table_name, 'ชื่อหรือรหัสว่าง' AS problem, id, name AS value
FROM names WHERE btrim(name) = ''
UNION ALL
SELECT 'product', 'ชื่อหรือรหัสว่าง', id, name
FROM product WHERE btrim(name) = ''
UNION ALL
SELECT table_name, 'ชื่อหรือรหัสซ้ำโดยไม่สนตัวพิมพ์', id, name
FROM duplicate_names WHERE total > 1
UNION ALL
SELECT 'product_sku', 'สต็อกติดลบ', id, stock::text
FROM product_sku WHERE stock < 0
UNION ALL
SELECT 'product_sku', 'ราคาไม่มากกว่า 0', id, price::text
FROM product_sku WHERE price <= 0
UNION ALL
SELECT 'product_sku', 'ราคาก่อนลดไม่มากกว่าราคาขาย', id, compare_at_price || ' / ' || price
FROM product_sku WHERE compare_at_price <= price
UNION ALL
SELECT 'variant_option', 'รหัสสีไม่ใช่ #RRGGBB', id, color_hex
FROM variant_option WHERE color_hex !~ '^#[0-9A-Fa-f]{6}$'
UNION ALL
SELECT 'product', 'slug ผิดรูปแบบ', id, slug
FROM product WHERE slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
UNION ALL
SELECT 'product_image', 'path ของรูปผิดรูปแบบ', id, path
FROM product_image
WHERE path !~ '^products/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$'
UNION ALL
SELECT 'product_image', 'ลำดับรูปหลักซ้ำ', id, 'สินค้า ' || product_id || ' ลำดับ ' || sort_order
FROM main_images WHERE total > 1
ORDER BY 1, 2, 4;
