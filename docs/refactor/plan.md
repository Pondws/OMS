# แผน refactor

อ้างอิงโค้ดที่ commit `6665237` (branch `dev`) ทำทีละ PR ตามลำดับ
หน้าตาและการทำงานต้องเหมือนเดิม ยกเว้นข้อที่บอกว่าเป็นการแก้บั๊กหรือความปลอดภัย
และฟีเจอร์ที่ระบุไว้ในแผน ซึ่งต้องแยก PR และใช้ branch `feat/`

## สถานะก่อนเริ่ม

| ตรวจ | ผล |
|---|---|
| `npm ci` ใน `apps/admin` | ไม่ผ่าน `package-lock.json` ไม่ตรงกับ `package.json` (ajv, json-schema-traverse) |
| typecheck admin | ผ่าน ยกเว้นชนิดไฟล์รูปที่ `next dev` หรือ `next build` สร้างให้เอง |
| lint admin | 1 error ที่ `src/hooks/use-mobile.ts` และ 32 warning |
| typecheck api | ไม่ผ่าน จาก auth เก่าและ type ของ library |
| เทสต์ | ยังไม่มี |

ยังไม่ได้ตรวจ: typecheck ของ API แบบครบหลัง `prisma generate` และ `next build` จนจบ

## PR 0: เตรียม repo

- [x] เพิ่มไฟล์ชุดนี้
- [x] เพิ่ม `!.env.example` ใน `apps/admin/.gitignore` ใต้บรรทัด `.env*`
- [x] รัน `npm install` ใน `apps/admin` ให้ lock file ตรง แล้วยืนยันว่า `npm ci` ผ่าน
- [x] เพิ่ม script `typecheck` (`tsc --noEmit`) ทั้งสองแอป
- [x] เปิด `skipLibCheck` ใน `apps/api/tsconfig.json` เพราะ error มาจากไฟล์ type ของ library
- [x] แก้ lint error ที่ `use-mobile.ts`

เสร็จเมื่อ: `npm ci` ผ่านทั้งสองแอป typecheck, lint และ build ของ admin ผ่าน (API ยังเหลือ error จาก auth เก่าได้)

## PR 1: ความปลอดภัย

- [x] `lib/auth.ts`: ตั้ง `emailAndPassword.disableSignUp: true`
- [x] เตรียมวิธีสร้างบัญชีแรกในฐานข้อมูลเปล่า เช่น คำสั่งที่รันจากเครื่องผู้ดูแลเท่านั้น
- [x] สร้าง `routes.ts` รวมทุก route และใส่ `authenticate` ที่เดียว ยกเว้น `/api/auth/*`
- [x] `POST /products` ที่ไม่มี token ต้องตอบ 401
- [x] ลบ `modules/auth`, `modules/user`, `lib/jwt.ts`, `jobs/cleanup-tokens.ts`, `middlewares/role.middleware.ts`
- [x] ย้าย type `AuthUser` ไป `types/express.d.ts` ก่อนลบ
- [x] เอา cleanup job ออกจาก `server.ts`
- [x] ถอน `bcrypt`, `jsonwebtoken`, `cookie-parser`, `nodemon` และ type ของมัน ถ้าไม่มีที่ใช้แล้ว
- [x] CORS ใน `app.ts` อ่านจาก `FRONTEND_URL` แทนค่าที่เขียนตายตัว
- [x] ให้ `better-auth` เป็นเวอร์ชันเดียวกันทั้งสองแอป

เสร็จเมื่อ: ล็อกอินและออกจากระบบได้เหมือนเดิม สมัครเองผ่าน `/api/auth/sign-up/email` ไม่ได้ typecheck ของ API ผ่าน

## PR แทรก: จัด format

ทำก่อน PR 2 เพื่อไม่ให้การจัด format ปนกับการแก้ logic ใน PR ถัดไป

- [x] ลง Prettier ที่ root ที่เดียว (`semi: false`, `printWidth: 100`, LF) พร้อม script `format` และ `format:check`
- [x] เพิ่ม husky และ lint-staged ให้จัด format ก่อน commit
- [x] จัด format โค้ดเดิมทั้งหมด ยกเว้น `*.md`, migration และไฟล์ generated
- [x] เพิ่ม `.git-blame-ignore-revs` ต้อง merge แบบ merge commit ไม่ใช่ squash หรือ rebase

ยังไม่ทำ: เรียง class ของ Tailwind ด้วย `prettier-plugin-tailwindcss` เพราะอาจเปลี่ยนผลของ `tailwind-merge` ต้องแยก PR

เสร็จเมื่อ: `format:check` ผ่าน และ logic ไม่เปลี่ยน

## PR แทรก: บั๊กที่ผู้ใช้เจอ

ทำหลัง PR จัด format และก่อน PR 2 เพราะตอนนี้ปรับสต็อกไม่ได้ ที่มา: `/code-review` วันที่ 2026-12-28

- [x] ปรับสต็อก: หน้าเว็บเรียก `/inventory/adjust` แต่ API มี `/inventory/adjustments` แก้ URL และการอ่านคำตอบ (API ส่งแบบไม่ห่อ `data`) พร้อมกัน
- [x] ป้าย "ใกล้หมด" เช็ก `IN_STOCK` ต้องเป็น `LOW_STOCK`
- [x] ช่องจำนวนใน `InventoryAdjustForm` รับแค่ 4 หลัก ให้รับได้ถึงค่าสูงสุดของ API (1,000,000)
- [x] ฟอร์มสินค้า: บังคับเลือกหมวดหมู่และมีรูปหลักอย่างน้อย 1 รูป พร้อมข้อความเตือน
- [x] ล็อกอินไม่สำเร็จต้องมีข้อความ เพราะ `handleError` ยังไม่รู้จัก error ของ better-auth
- [x] ตัวเลือกสินค้า: API รับและบันทึก `type` (`TEXT`, `CIRCLE`)
- [x] ตัวเลือกสินค้า: ซ่อนปุ่มแก้ไขและลบไว้จนกว่าจะมี API
- [x] หมวดหมู่และแท็ก: เปลี่ยนแค่สถานะแล้วต้องบันทึกได้ และช่อง "วันที่สร้าง" ต้องแสดง `createdAt`

เสร็จเมื่อ: ลองทุกข้อบนหน้าเว็บแล้วผ่าน

## PR 2: บั๊ก API และเทสต์

- [x] ตั้งระบบเทสต์ของ API และเพิ่ม script `test`
- [x] เปลี่ยน `throw new Error` ใน service เป็น `AppError` ที่มี status ถูกต้อง (404, 409, 400)
- [x] `product.service.ts` ใส่ `await` ที่การเช็กหมวดหมู่ใน `assertReferences`
- [x] สร้างสินค้าแล้วบันทึก `StockMovement` แบบ `INITIAL` ใน transaction เดียวกัน เมื่อสต็อกมากกว่า 0
- [x] เอา `try/catch` ที่ตอบ 500 ทุกกรณีออกจาก `product-tag.controller.ts`
- [x] แปลง error ชื่อซ้ำของ Prisma (`P2002`) เป็น 409 และไม่พบข้อมูล (`P2025`) เป็น 404
- [x] ย้ายฟังก์ชันปรับสต็อกออกมาให้โมดูลอื่นเรียกได้
- [x] (รีวิว) เรียงลำดับรายการสต็อกให้แน่นอน เพราะ `getAll` ไม่มี `orderBy` แบ่งหน้าแล้วอาจซ้ำหรือหาย
- [x] (รีวิว) จำกัด `initialStock` สูงสุดทั้ง API และฟอร์ม
- [x] (รีวิว) JSON ผิดรูปแบบต้องตอบ 400 ไม่ใช่ 500
- [x] ลบหมวดหมู่ที่ยังมีสินค้าอยู่ต้องตอบ 409 (เพิ่มระหว่างทำ)

ข้อที่มี (รีวิว) มาจาก `/code-review` ให้ยืนยันกับโค้ดก่อนแก้

เทสต์อย่างน้อย: สร้างสินค้าสำเร็จ, หมวดหมู่ไม่มีจริง, SKU ซ้ำ, ปรับสต็อกทั้ง 3 แบบ, ลดเกินที่มี, เรียก API โดยไม่ล็อกอิน

## PR 3: รูปแบบคำตอบ API

- [x] รายการ `{ data, meta }` รายตัว `{ data }` ทุกโมดูล
- [x] ใช้ `validate()` ใน route ที่เดียว เอาการ parse ซ้ำใน controller และ service ออก
- [x] ตรวจ `params` ของแท็กด้วย เพราะ id ที่ไม่ใช่ uuid ยังตอบ 500
- [x] ลบ `asyncHandler` และไฟล์ `*.type.d.ts` (ยกเว้น `upload-image.type.d.ts` ที่อยู่ใน PR 4) ย้าย type ไปอยู่กับ schema
- [x] ใช้ named export แบบ `inventory`
- [x] แก้ `apps/admin/src/apis` ให้ตรงกันทุกจุด
- [x] (รีวิว) จำนวนตัวเลือกและ SKU สูงสุดในฟอร์มสินค้าให้ตรงกับ API (3 และ 200)
- [x] ฟอร์มสินค้าไม่รับ slug ภาษาไทย แต่ API รับ ตกลงใช้เฉพาะ `a-z 0-9 -` ทั้งสองฝั่ง
- [x] (รีวิว) ตัวกรองวันที่ต้องรวมวันสุดท้ายทั้งวัน
- [x] (รีวิว) ตัวกรองวันที่หน้าสต็อกยังไม่มีผล ตกลงเอาออก
- [x] (รีวิว) session หมดอายุต้องพาไปหน้าล็อกอิน และตารางต้องแสดงสถานะผิดพลาดแทนตารางว่าง

เสร็จเมื่อ: ทุกหน้าที่มีอยู่ทำงานเหมือนเดิม

## PR 4: อัปโหลดรูป

- [x] ตรวจรูปจริงด้วย `sharp` หมุนตาม EXIF แปลงเป็น WebP สองขนาด: ด้านยาว 1600px และ 400px (`-sm`)
- [x] ตั้งชื่อไฟล์จาก uuid ไม่ใช้นามสกุลจากชื่อเดิม และตั้ง cache 1 ปี
- [x] แปลง error ของ `multer` เป็น 400 พร้อมข้อความ และเช็กขนาดที่หน้าเว็บก่อนส่ง
- [x] ถ้าอัปโหลดหลายรูปแล้วพังกลางทาง ให้ลบรูปที่ขึ้นไปแล้ว
- [x] ไม่รับ GIF
- [x] เพิ่ม `path` ใน `ProductImage` แปลงข้อมูลจาก `url` แล้วให้ API ต่อ URL ตอนส่งออก ยังไม่ลบ `url` ใน PR นี้
- [x] รับเฉพาะ path ใน bucket `images`
- [x] งานรายวันหารูปที่เก่ากว่า 24 ชั่วโมงและไม่มีใครใช้ ช่วงแรกแสดงรายการอย่างเดียว ยังไม่ลบ
- [x] ลบ `upload.middleware.ts` และ `upload-image.type.d.ts`

## PR 5: เปลี่ยนชื่อ

| เดิม | ใหม่ |
|---|---|
| `ProductVariant` | `VariantAttribute` |
| `Variant` | `VariantOption` |
| `ProductOption` | `ProductAttribute` |
| `variantId`, `variantIds` | `optionId`, `optionIds` |
| `shard` | `shared` |
| `productVariantId` | `attributeId` |
| `ProductVariantType` (enum) | `VariantAttributeType` |
| `Product.options`, `options` ใน `/products` | `attributes` |
| `ProductVariant.variants` | `VariantAttribute.options` |
| `/product-variants` (API) | `/variant-attributes` |

- [x] คง `ProductSku` ไว้
- [x] ใน Prisma ใช้ `@@map` และ `@map` ชี้ชื่อเดิม ตารางและคอลัมน์ในฐานข้อมูลต้องไม่เปลี่ยน
- [x] ห้ามแก้ prop `variant` ของปุ่มและ component ใน `ui/`
- [x] SQL ที่เขียนเอง (ย้ายไปอยู่ใน `inventory/stock.ts` แล้ว) ยังใช้ชื่อตารางเดิม
- [x] path ของ API และ field ต้องเปลี่ยนพร้อมกันทั้งสองแอป URL ของหน้าเว็บยังไม่เปลี่ยน

เสร็จเมื่อ: เทียบ schema ใหม่กับ migration เดิมแล้วไม่มีคำสั่งลบหรือสร้างตาราง คอลัมน์ใหม่

## PR แทรก: ชื่อในฐานข้อมูลเป็น snake_case

ทำหลัง PR 5 เพื่อตั้งชื่อตารางครั้งเดียวตามชื่อ model ใหม่
PostgreSQL ใช้ snake_case ทั้งตาราง คอลัมน์ และ enum ส่วน Prisma model เป็น PascalCase และ field เป็น camelCase เหมือนเดิม

- [x] เพิ่ม `@@map` แบบ snake_case ให้ทุก model ของร้านและ enum เช่น `product_sku`, `stock_movement`
- [x] เพิ่ม `@map` ให้ทุกคอลัมน์ รวมตาราง auth เช่น `created_at` (`productVariantId` เป็น `attribute_id`, `variantId` เป็น `option_id`)
- [x] สร้างไฟล์ migration ด้วย `ALTER TABLE ... RENAME TO` รวมชื่อ constraint และ index แล้วให้ตรวจก่อนรัน
- [x] ตารางเชื่อม `_ProductToProductTag` เปลี่ยนเป็น `_product_to_product_tag` (คอลัมน์ `A`, `B` Prisma บังคับไว้)
- [x] แก้ชื่อใน SQL ที่เขียนเองใน `inventory/stock.ts` และเทสต์

เสร็จเมื่อ: migration ไม่มีคำสั่งลบหรือสร้างตาราง และข้อมูลเดิมอยู่ครบ

## PR 6: โครงสร้าง admin

ย้ายไฟล์อย่างเดียว ไม่แก้ logic ใช้ `git mv` ถ้าชื่อต่างกันแค่ตัวพิมพ์ให้ย้ายสองจังหวะ
แสดงรายการ "จากไหนไปไหน" ให้ตรวจก่อนลงมือ

```text
apps/admin/src/
├─ app/
├─ features/
│  ├─ auth/  inventory/  product/
│  ├─ product-category/  product-tag/  variant-attribute/
├─ components/
│  ├─ ui/       ไม่แตะ
│  ├─ layout/   app-sidebar, header
│  └─ shared/   data-table, form-select, image-upload ...
├─ hooks/  lib/  types/
```

- `Sidebar` เป็น `AppSidebar`, `Select` เป็น `FormSelect` เพราะชื่อซ้ำกับ `ui/`

## PR 7: ลดโค้ดซ้ำ

- [x] รวมส่วนที่ซ้ำของตาราง ฟอร์ม และ API ของหมวดหมู่กับแท็ก แต่ยังเพิ่ม field ต่างกันได้
      เพราะดีไซน์ใหม่หมวดหมู่จะมี slug หมวดแม่ และลำดับ ส่วนแท็กจะมีสี
      (รวมเฉพาะ admin ฝั่ง `apps/api` ไม่รวม เพราะ service ต่างกันแล้ว)
- [x] เพิ่มระบบเทสต์ใน admin และเขียนเทสต์ `buildSkus` ก่อนย้าย
- [x] แยก `buildSkus`, `buildImageGroups` และการแปลงข้อมูลออกจาก `ProductForm`
- [x] ฟอร์มหมวดหมู่ใช้ query key ของแท็ก (`product-tag`) ต้องเป็น `product-category`
- [x] ตัวกรอง "ทุกสถานะสต็อก" มีค่าเป็น `IN_STOCK` ต้องแก้ก่อนนำไปใช้
- [x] (รีวิว) ปิดปุ่มบันทึกสินค้าระหว่างอัปโหลดรูป
- [x] (รีวิว) แผงสต็อกต้องไม่ปิดเมื่อคลิกแถวอื่น

## PR แทรก: เรียง import

ทำหลัง PR 7 และก่อน PR 8 เพื่อไม่ให้การเรียง import ปนกับการแก้ logic

- [x] ลง `@ianvs/prettier-plugin-sort-imports` ที่ root ให้ hook ก่อน commit เรียง import ให้เอง
- [x] แบ่งเป็น 3 กลุ่ม: library (React และ Next.js ขึ้นก่อน), `@/` และไฟล์ใกล้เคียง (`./`, `../`)
- [x] เรียงทั้ง repo รวม `components/ui/` แยก commit และเพิ่มใน `.git-blame-ignore-revs` ต้อง merge แบบ merge commit
- [x] เปลี่ยน `type` ใน `package.json` ที่ root เป็น `module`

เสร็จเมื่อ: `format:check` ผ่าน และ logic ไม่เปลี่ยน

## PR 8: เก็บงานที่เจอใน PR 7

แยก branch หลัง PR 7 merge แล้ว เพราะใช้ `useListQuery` จาก PR นั้น

- [x] API แท็กต้องไม่รับชื่อว่าง ใช้ `trim().min(1)` เหมือนหมวดหมู่ ทั้งตอนสร้างและแก้ไข พร้อมเทสต์
- [x] ฟอร์มหมวดหมู่และแท็กเตือนเป็นภาษาไทย ไม่รับชื่อที่มีแต่ช่องว่าง และยาวไม่เกิน 100 ตัวตาม API
- [x] หน้าล็อกอินเตือนเป็นภาษาไทย (ตอนนี้เป็น "Email is required" และ "Password is required")
- [x] ตารางสต็อกและตัวเลือกสินค้าใช้ `useListQuery` โดยตัวเลือกสินค้ายังแสดงข้อมูลเดิมระหว่างเปลี่ยนหน้า
      ตารางสินค้ายังไม่แตะ เพราะยังไม่ได้ต่อ API

เสร็จเมื่อ: เปลี่ยนหน้าและรีเฟรชทั้งสองตารางแล้วทำงานเหมือนเดิม และชื่อว่างบันทึกไม่ได้

## PR 9: เรื่องที่ค้างจาก PR 8

แยก branch `fix/keep-table-rows-and-thai-login` หลัง PR 8 merge แล้ว

- [x] ตารางตัวเลือกสินค้าแสดงแถวเดิมระหว่างเปลี่ยนหน้า เดิมขึ้น "กำลังโหลด..."
      ต้นเหตุคือ `memo` ที่ห่อตาราง ทำให้ React สร้างตารางใหม่เมื่อ URL เปลี่ยน ไม่ใช่ `new QueryClient()` ใน `app/layout.tsx`
- [x] `useListQuery` อ่านเลขหน้าและตัวกรองจาก URL ที่เดียว และเปลี่ยน URL ด้วย `history.replaceState`
- [x] หน้าล็อกอินเป็นภาษาไทยทั้งหน้า (เดิมมี Login, Email, Password)

เสร็จเมื่อ: แถวเดิมไม่หายระหว่างเปลี่ยนหน้า และหน้าล็อกอินไม่มีข้อความภาษาอังกฤษ

## PR แทรก: กดแถวไปหน้าแก้ไข

แยก branch `feat/table-row-edit` หลัง PR 9 merge แล้ว เป็นฟีเจอร์ใหม่จึงแยกจาก PR 9

- [x] `define-module.ts` เปลี่ยน `path()` เป็น `path.list`, `path.create` และ `path.edit(id)` พร้อมเทสต์
      เพราะ `path("edit")` เดิมไม่มี id และชี้ไปหน้าที่ไม่มีจริง
- [x] ตารางหมวดหมู่และแท็กกดแถว หรือกด Enter/Space แล้วไปหน้าแก้ไข
      ตัวเลือกสินค้ายังไม่เปิดให้กด เพราะยังไม่มี API แก้ไข ส่วนสต็อกเปิดแผงปรับสต็อกเหมือนเดิม
- [x] หน้าแก้ไขหมวดหมู่และแท็กแจ้ง "โหลดข้อมูลไม่สำเร็จ" พร้อมปุ่มลองใหม่ และบันทึกไม่ได้จนกว่าจะโหลดเสร็จ
      เดิมแสดงฟอร์มว่าง ถ้ากรอกแล้วบันทึกจะทับสถานะเดิม

เสร็จเมื่อ: กดแถวแล้วแก้ไขและบันทึกได้ทั้งสองตาราง

## PR แทรก: ตรวจข้อมูลที่ API และหน้าเว็บ

แยก branch `fix/input-validation` หลัง PR กดแถวไปหน้าแก้ไข merge แล้ว
ทุกข้อลองยิง API จริงกับ `oms_test` แล้ววันที่ 2026-12-28 ยกเว้นข้อที่เป็นของหน้าเว็บ

- [x] schema ข้อความกลาง: ปรับ Unicode เป็นรูปเดียวกัน ตัดช่องว่าง ไม่รับอักขระควบคุมและชื่อที่มองไม่เห็น
      ใช้กับชื่อ หมายเหตุ และช่องค้นหา ส่วนรายละเอียดสินค้ายังขึ้นบรรทัดใหม่ได้ (ตอนนี้อักขระ NUL ทำให้ตอบ 500)
- [x] ตัวเลือกสินค้า: `colorHex` ต้องเป็น `#RRGGBB`, แบบ `CIRCLE` ต้องมีสี, แบบ `TEXT` ต้องไม่มีสี
      ชื่อค่าซ้ำแบบไม่สนตัวพิมพ์ไม่ได้ และจำกัดจำนวนค่าไม่เกิน 50 เท่ากับที่สินค้าเลือกได้
- [x] ชื่อและรหัส SKU ที่ต่างแค่ตัวพิมพ์ถือว่าซ้ำ ตอบ 409
- [x] สินค้าที่เปิดขายต้องมี SKU ที่เปิดขายอย่างน้อย 1 รายการ (ตอนนี้กันแค่หน้าเว็บ)
- [x] ราคาต้องมากกว่า 0 และใช้หมวดหมู่หรือแท็กที่ปิดใช้งานกับสินค้าใหม่ไม่ได้
- [x] สต็อกหลังปรับต้องไม่เกินค่าสูงสุด ตอบ 409 แทน 500
- [x] วันที่เริ่มต้องไม่หลังวันสิ้นสุด และต้องส่งมาคู่กัน
- [x] body ที่มี field ที่ไม่รู้จักตอบ 400 ต้องเอา `sortOrder` และ `id` ออกจากที่ฟอร์มตัวเลือกสินค้าส่ง
- [x] หน้าเว็บใช้กฎเดียวกับ API และไม่ส่ง `page` หรือ `limit` ที่ผิดจาก URL ไป API

เสร็จเมื่อ: มีเทสต์ครบทุกข้อ และข้อมูลผิดไม่ทำให้ API ตอบ 500

## PR แทรก: ข้อจำกัดในฐานข้อมูล

แยก branch `fix/db-constraints` หลัง PR ตรวจข้อมูล merge แล้ว ตอนนี้ฐานข้อมูลไม่มี `CHECK` เลย
จึงรับสต็อกติดลบ ราคาติดลบ และชื่อว่างได้

- [x] เตรียม SQL แบบอ่านอย่างเดียวหาข้อมูลเดิมที่ผิดกฎ ให้ผู้ใช้รันและแก้ข้อมูลก่อน
- [x] สร้างไฟล์ migration แล้วให้ตรวจก่อนรัน
  - `CHECK`: สต็อกไม่ติดลบ, ราคามากกว่า 0, ราคาก่อนลดมากกว่าราคาขาย, ชื่อไม่ว่าง
  - `CHECK`: รูปแบบของสี, slug และ path ของรูป
  - unique แบบไม่สนตัวพิมพ์ของชื่อและรหัส SKU
  - ลำดับรูปหลักห้ามซ้ำ เพราะ unique เดิมไม่กันเมื่อ `group_id` เป็น null
- [x] แปลง error จากข้อจำกัดใหม่เป็นข้อความภาษาไทย ไม่ตอบ 500

เสร็จเมื่อ: เทสต์ที่เขียนลงฐานข้อมูลตรงด้วยข้อมูลผิดถูกปฏิเสธทุกข้อ และข้อมูลเดิมอยู่ครบ

## PR แทรก: ลบของที่ไม่ใช้

แยก branch `chore/remove-unused` หลัง PR ข้อจำกัดในฐานข้อมูล merge แล้ว ทำก่อน PR 10 เพื่อให้เหลือโค้ดที่ต้องย้ายน้อยลง
ค้นหาชื่อซ้ำอีกครั้งก่อนลบทุกข้อ

- [x] ถอน `zustand` และ `@dnd-kit/react` ออกจาก admin (ยังใช้ `@dnd-kit/core`, `sortable`, `utilities`)
- [x] ถอน `@types/express-serve-static-core` ออกจาก api ถ้า typecheck ยังผ่าน ส่วน `express-rate-limit` เก็บไว้
- [x] ลบ `components/ui/index.ts` เพราะทุกที่ import จากแต่ละไฟล์โดยตรง
- [x] ลบรูปจาก template ใน `apps/admin/public`: `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`
- [x] ลบ `productApi.getAll`, `productApi.deleteByID` และ `variantAttributeApi.delete` เพราะไม่มีใครเรียกและยังไม่มี API
- [x] ลบ `OptionValuesPreview` และ type `InventoryDetailRow`, `ListQuery`, `IdParams`
- [x] ลบโค้ดที่ comment ไว้ใน `product-table.tsx`, `inventory.columns.tsx`, `inventory.types.d.ts`,
      `variant-attribute.columns.tsx` และ `use-table-query.ts`
- [x] ลบ comment เดิมที่ไม่ตรงกฎ Comment ใน `CLAUDE.md` รวมถึงเส้นแบ่งส่วน
      ยกเว้น `product-form.tsx` ให้ลบตอนแยกไฟล์ใน PR 10
- [x] เขียน `apps/admin/README.md` ใหม่แทนข้อความจาก template

เก็บไว้: `ui/alert-dialog.tsx` (กล่องยืนยันลบ), `ui/field.tsx` (รอดูดีไซน์ใหม่), `STOCK_STATUS_OPTIONS` (ตัวกรองสต็อก)
และ `deleteById` ของหมวดหมู่และแท็ก (รอปุ่มลบ)

เสร็จเมื่อ: `npm ci`, typecheck, lint, test และ build ผ่าน และทุกหน้าทำงานเหมือนเดิม

## PR 10: refactor ฟอร์มสินค้าและโค้ดที่ใช้ร่วมกัน

แยก branch `refactor/product-form` หลัง PR ลบของที่ไม่ใช้ merge แล้ว

- [x] `PRODUCT` และ `VARIANT_ATTRIBUTE` ใช้ `defineModule` และลบ `detailPath` ที่ไม่มีใครใช้
- [x] ตัด `status` ที่ไม่มีใครส่งออกจาก `text()` พร้อม type และข้อความที่ไม่ได้ใช้
- [x] ลบ `create-crud-api.ts` ให้หมวดหมู่และแท็กเขียน API ในไฟล์ของโมดูลเอง และระบุ type ของคำตอบแทน `any`
- [x] เปลี่ยนชื่อ `lib/axios.ts` เป็น `lib/api-client.ts` และชื่อที่ export จาก `axios` เป็น `apiClient` เพราะซ้ำกับชื่อ library (แก้ตาม 6 ไฟล์)
- [x] ใช้ `Id` ไม่ใช้ `ID` ในชื่อตัวแปรและฟังก์ชัน: เปลี่ยน `getByID` และ `deleteByID` ใน admin เป็น `getById` และ `deleteById`
      และเพิ่มกฎนี้ใน `CLAUDE.md` ส่วนข้อความบนหน้าจอใช้ "ID" ได้
- [x] เอา `memo` ออกจากตารางและฟอร์มที่เหลือ 8 จุดใน `features/` แต่เก็บ `useMemo` ไว้
- [x] แยกการจัดการรูปและตัวเลือกออกจาก `ProductForm` เป็น `use-product-images.ts` และ `use-product-attributes.ts`
      ส่วนที่คำนวณล้วนย้ายไป `product-sku.ts` โดยเขียนเทสต์ก่อนย้าย
- [x] รวมช่องเลือกสถานะที่ซ้ำกันใน `ProductForm` และ `MasterDataForm` ไว้ใน `components/shared`
- [x] ย้ายการอ่านและบันทึกของทั้ง 5 โมดูลไปไว้ใน `<module>.queries.ts` ตามข้อตกลงสำหรับโมดูลใหม่

เสร็จเมื่อ: สร้างสินค้าแบบมีและไม่มีตัวเลือก และอัปโหลด ลบ เรียงรูปได้เหมือนเดิม

## PR 11: การโหลดข้อมูลและ cache

แยก branch `fix/data-loading` หลัง PR 10 merge แล้ว

- [x] `app/layout.tsx`: สร้าง `QueryClient` ใน `useState` เพราะตอนนี้สร้างใหม่ทุกครั้งที่ layout render และ cache จะหาย
- [x] ล็อกเอาต์แล้วลบทุก query ยกเว้น `["auth", "me"]` ที่ตั้งเป็น `null` ให้ `AuthGuard` ซ่อนหน้าทันที เพราะตอนนี้ล้างแค่ข้อมูลผู้ใช้ คนที่ล็อกอินต่อในแท็บเดิมอาจเห็นข้อมูลของคนก่อน
- [x] ตั้ง `retry` ของ `useQuery` ไม่ให้ลองซ้ำเมื่อได้ 4xx หรือหมดเวลา และลองซ้ำไม่เกิน 2 ครั้งในกรณีอื่น พร้อมเทสต์
- [x] ตั้ง `timeout` ใน `lib/api-client.ts` 15 วินาที และอัปโหลดรูป 60 วินาที
      ถ้าบันทึกแล้วหมดเวลา ข้อความต้องบอกให้ตรวจข้อมูลก่อนลองใหม่ เพราะ API อาจบันทึกไปแล้ว เช่น ปรับสต็อก
      และล้าง cache ของรายการเมื่อบันทึกไม่สำเร็จด้วย เพื่อให้ตรวจจากข้อมูลล่าสุด
- [x] ตั้ง `staleTime` 1 นาทีให้ `list` ของหมวดหมู่ แท็ก และตัวเลือกสินค้า
      ไม่ตั้งให้สต็อกเพราะต้องเห็นยอดล่าสุด และไม่ตั้งให้ `detail` เพราะฟอร์มอาจบันทึกข้อมูลเก่าทับสิ่งที่คนอื่นเพิ่งแก้

เสร็จเมื่อ: เปิดหน้ารายการเดิมซ้ำภายใน 1 นาทีไม่ยิง request ใหม่ บันทึกแล้วเห็นข้อมูลใหม่ทันที
และล็อกเอาต์แล้วไม่เหลือข้อมูลเดิมใน cache

## ข้อตกลงสำหรับโมดูลใหม่

เริ่มใช้กับโมดูลที่สร้างหลังแผนนี้จบ เช่น ออเดอร์

- `<module>.api.ts` ส่ง request และตรวจคำตอบด้วย schema เริ่มจากออเดอร์และการชำระเงิน
- `<module>.queries.ts` เก็บ `queryOptions` สำหรับอ่านข้อมูล และ hook สำหรับบันทึก เช่น `useCreateOrder`
- hook บันทึกต้อง `return` ผลของ `invalidateQueries` ใน `onSuccess` เอง ไม่ปล่อยให้แต่ละหน้าจำ
- ข้อความแจ้งและการเปลี่ยนหน้าอยู่ใน component ผ่าน callback ของ `mutate()`
- ใช้ `defineModule` และ `useListQuery` ต่อได้ ส่วน API เขียนในไฟล์ของแต่ละโมดูล ไม่ใช้ตัวสร้างกลาง

โมดูลเดิมใช้ `<module>.queries.ts` แล้ว แต่ schema ตรวจคำตอบยังไม่ย้ายรวดเดียว สินค้า สต็อก และตัวเลือกสินค้าย้ายตอนทำดีไซน์ใหม่หรือต่อ API เพิ่ม
ส่วนหมวดหมู่และแท็กใช้ `MasterDataForm` ต่อจนกว่าฟอร์มจะเริ่มต่างกัน

## ยังไม่ทำในแผนนี้

ฟีเจอร์ใหม่ที่นึกได้ระหว่างทำให้จดไว้ที่นี่ ไม่แทรกเข้า PR ที่กำลังทำ

งานที่ทำต่อหลังแผนนี้จบเรียงลำดับไว้ที่ `docs/plans/README.md` เช่น CI, ตาราง, ตัวเลือกสินค้า และสิทธิ์พนักงาน

bucket ส่วนตัวสำหรับสลิป, ดีไซน์ใหม่, ออเดอร์

- ประวัติสต็อก: แสดงรายการล่าสุดในแผงปรับสต็อก คอลัมน์ "อัปเดตล่าสุด" และหน้าประวัติในเมนู
- ค้นหาสต็อกด้วยรหัส SKU หรือชื่อสินค้า
- กลับจากหน้าสร้างหรือแก้ไขแล้วให้อยู่หน้าและตัวกรองเดิมของตาราง ตอนนี้กลับไปหน้า 1 เสมอ
- Rate limit ของ API ต้องทำก่อนขึ้น production
  - ล็อกอิน: ตอนนี้ใช้ค่าเริ่มต้นของ Better Auth (3 ครั้งต่อ 10 วินาทีต่อ IP และเปิดเฉพาะ `NODE_ENV=production`)
    ให้เขียน `rateLimit` ใน `lib/auth.ts` ให้ชัด และตั้ง `advanced.ipAddress` ให้ตรงกับ proxy ของ hosting
    ถ้าหา IP ไม่ได้ ทุกคนจะใช้โควตาเดียวกันจนล็อกอินไม่ได้ทั้งร้าน ต้องรู้ก่อนว่าจะ deploy ที่ไหน
  - อัปโหลดรูป: ใช้ `express-rate-limit` ที่ลงไว้แล้วแต่ยังไม่ได้เรียกใช้ จึงยังไม่ถอนออก
  - ตัวนับอยู่ใน memory ถ้ารัน API หลาย instance ต้องเปลี่ยนไปเก็บที่ใช้ร่วมกันได้
  - API หลังร้านอื่นยังไม่เร่ง เพราะต้องล็อกอินก่อน แต่ API ของหน้าร้านที่ลูกค้าเรียกได้ต้องมีตั้งแต่แรก
