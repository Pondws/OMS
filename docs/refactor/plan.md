# แผน refactor

อ้างอิงโค้ดที่ commit `6665237` (branch `dev`) ทำทีละ PR ตามลำดับ
หน้าตาและการทำงานต้องเหมือนเดิม ยกเว้นข้อที่บอกว่าเป็นการแก้บั๊กหรือความปลอดภัย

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

- [ ] API แท็กต้องไม่รับชื่อว่าง ใช้ `trim().min(1)` เหมือนหมวดหมู่ ทั้งตอนสร้างและแก้ไข พร้อมเทสต์
- [ ] ฟอร์มหมวดหมู่และแท็กเตือนเป็นภาษาไทย ไม่รับชื่อที่มีแต่ช่องว่าง และยาวไม่เกิน 100 ตัวตาม API
- [ ] หน้าล็อกอินเตือนเป็นภาษาไทย (ตอนนี้เป็น "Email is required" และ "Password is required")
- [ ] ตารางสต็อกและตัวเลือกสินค้าใช้ `useListQuery` โดยตัวเลือกสินค้ายังแสดงข้อมูลเดิมระหว่างเปลี่ยนหน้า
      ตารางสินค้ายังไม่แตะ เพราะยังไม่ได้ต่อ API

เสร็จเมื่อ: เปลี่ยนหน้าและรีเฟรชทั้งสองตารางแล้วทำงานเหมือนเดิม และชื่อว่างบันทึกไม่ได้

## ยังไม่ทำในแผนนี้

ระบบสิทธิ์พนักงาน, bucket ส่วนตัวสำหรับสลิป, ดีไซน์ใหม่, API ดู แก้ไข และลบสินค้า, ออเดอร์

- (รีวิว) กล่องยืนยันลบตัวเลือกสินค้าต้องบอกชื่อรายการที่จะลบ ย้ายมาจาก PR 7 ให้ทำพร้อม API ลบ เพราะปุ่มลบถูกซ่อนอยู่
