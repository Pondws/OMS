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

## PR 2: บั๊ก API และเทสต์

- [ ] ตั้งระบบเทสต์ของ API และเพิ่ม script `test`
- [ ] เปลี่ยน `throw new Error` ใน service เป็น `AppError` ที่มี status ถูกต้อง (404, 409, 400)
- [ ] `product.service.ts` ใส่ `await` ที่การเช็กหมวดหมู่ใน `assertReferences`
- [ ] สร้างสินค้าแล้วบันทึก `StockMovement` แบบ `INITIAL` ใน transaction เดียวกัน เมื่อสต็อกมากกว่า 0
- [ ] เอา `try/catch` ที่ตอบ 500 ทุกกรณีออกจาก `product-tag.controller.ts`
- [ ] แปลง error ชื่อซ้ำของ Prisma (`P2002`) เป็น 409 และไม่พบข้อมูล (`P2025`) เป็น 404
- [ ] ย้ายฟังก์ชันปรับสต็อกออกมาให้โมดูลอื่นเรียกได้

เทสต์อย่างน้อย: สร้างสินค้าสำเร็จ, หมวดหมู่ไม่มีจริง, SKU ซ้ำ, ปรับสต็อกทั้ง 3 แบบ, ลดเกินที่มี, เรียก API โดยไม่ล็อกอิน

## PR 3: รูปแบบคำตอบ API

- [ ] รายการ `{ data, meta }` รายตัว `{ data }` ทุกโมดูล
- [ ] ใช้ `validate()` ใน route ที่เดียว เอาการ parse ซ้ำใน controller และ service ออก
- [ ] ลบ `asyncHandler` และไฟล์ `*.type.d.ts` ย้าย type ไปอยู่กับ schema
- [ ] ใช้ named export แบบ `inventory`
- [ ] แก้ `apps/admin/src/apis` ให้ตรงกันทุกจุด

เสร็จเมื่อ: ทุกหน้าที่มีอยู่ทำงานเหมือนเดิม

## PR 4: อัปโหลดรูป

- [ ] ตรวจรูปจริงด้วย `sharp` หมุนตาม EXIF แปลงเป็น WebP สองขนาด: ด้านยาว 1600px และ 400px (`-sm`)
- [ ] ตั้งชื่อไฟล์จาก uuid ไม่ใช้นามสกุลจากชื่อเดิม และตั้ง cache 1 ปี
- [ ] แปลง error ของ `multer` เป็น 400 พร้อมข้อความ และเช็กขนาดที่หน้าเว็บก่อนส่ง
- [ ] ถ้าอัปโหลดหลายรูปแล้วพังกลางทาง ให้ลบรูปที่ขึ้นไปแล้ว
- [ ] ไม่รับ GIF
- [ ] เพิ่ม `path` ใน `ProductImage` แปลงข้อมูลจาก `url` แล้วให้ API ต่อ URL ตอนส่งออก ยังไม่ลบ `url` ใน PR นี้
- [ ] รับเฉพาะ path ใน bucket `images`
- [ ] งานรายวันหารูปที่เก่ากว่า 24 ชั่วโมงและไม่มีใครใช้ ช่วงแรกแสดงรายการอย่างเดียว ยังไม่ลบ
- [ ] ลบ `upload.middleware.ts` และ `upload-image.type.d.ts`

## PR 5: เปลี่ยนชื่อ

| เดิม | ใหม่ |
|---|---|
| `ProductVariant` | `VariantAttribute` |
| `Variant` | `VariantOption` |
| `ProductOption` | `ProductAttribute` |
| `variantId`, `variantIds` | `optionId`, `optionIds` |
| `shard` | `shared` |

- คง `ProductSku` ไว้
- ใน Prisma ใช้ `@@map` และ `@map` ชี้ชื่อเดิม ตารางและคอลัมน์ในฐานข้อมูลต้องไม่เปลี่ยน
- ห้ามแก้ prop `variant` ของปุ่มและ component ใน `ui/`
- SQL ที่เขียนเองใน `inventory.service.ts` ยังใช้ชื่อตารางเดิม
- path ของ API และ field ต้องเปลี่ยนพร้อมกันทั้งสองแอป URL ของหน้าเว็บยังไม่เปลี่ยน

เสร็จเมื่อ: เทียบ schema ใหม่กับ migration เดิมแล้วไม่มีคำสั่งลบหรือสร้างตาราง คอลัมน์ใหม่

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

- [ ] รวมส่วนที่ซ้ำของตาราง ฟอร์ม และ API ของหมวดหมู่กับแท็ก แต่ยังเพิ่ม field ต่างกันได้
      เพราะดีไซน์ใหม่หมวดหมู่จะมี slug หมวดแม่ และลำดับ ส่วนแท็กจะมีสี
- [ ] เพิ่มระบบเทสต์ใน admin และเขียนเทสต์ `buildSkus` ก่อนย้าย
- [ ] แยก `buildSkus`, `buildImageGroups` และการแปลงข้อมูลออกจาก `ProductForm`

## ยังไม่ทำในแผนนี้

ระบบสิทธิ์พนักงาน, bucket ส่วนตัวสำหรับสลิป, ดีไซน์ใหม่, API ดู แก้ไข และลบสินค้า, ออเดอร์
