# แผนมุมมองต้องคืนเงิน และล้างข้อมูลลูกค้าหน้าร้าน

มาจาก 2 หัวข้อใน `docs/known-issues.md`: "หาออเดอร์ที่ต้องคืนเงินจากรายการไม่ได้" และ "ลบข้อมูลส่วนตัวในออเดอร์ของลูกค้าหน้าร้านไม่ได้"
กฎเงินและสิทธิ์ใช้ตาม `orders.md` และ `roles.md` path ของ API เขียนย่อ ของจริงมี `/api/v1` นำหน้า

**ทำให้ได้:** เห็นทันทีว่ามีลูกค้าคนไหนที่ร้านต้องคืนเงิน และทำตามคำขอลบข้อมูลของลูกค้าหน้าร้านได้

**สถานะ:** ผู้ใช้ตกลงตามข้อเสนอทุกข้อเมื่อ 2026-12-31

| PR | Branch | ฐานข้อมูล |
|---|---|---|
| 1 | `feat/orders-to-refund` | ไม่แก้ |
| 2 | `feat/erase-walk-in-order` | ไม่แก้ |

ทำตามลำดับ เพราะทั้งสอง PR แก้ `order.service.ts` และ `order.response.ts` ของหน้าเว็บ

## ข้อตกลง

| เรื่อง | ที่ตกลง | เหตุผล |
|---|---|---|
| R1 ออเดอร์ไหนต้องคืนเงิน | ยกเลิกแล้วแต่ยังมีเงินที่รับไว้ หรือรับเกินยอดรวม ไม่ว่าสถานะใด | ตรงกับ "ต้องคืน" ในหน้าออเดอร์ |
| R2 แสดงที่ไหน | แท็บ "ต้องคืนเงิน" ต่อจาก "ค้างชำระ" พร้อมจำนวน และยอด "ต้องคืน ฿…" ใต้สถานะเงินในตารางออเดอร์ทุกมุมมอง | ออเดอร์ที่รับเกินมีสถานะเงินเป็น "ชำระแล้ว" ดูจากสถานะอย่างเดียวไม่รู้ |
| W1 ใครล้างได้ | ผู้จัดการและแอดมิน | เหมือนการลบลูกค้า |
| W2 ล้างแบบไหน | กดล้างทีละออเดอร์ ไม่ล้างเองตามอายุ | ทำตามคำขอของลูกค้าได้เลย ส่วนการล้างตามอายุต้องตกลงระยะเวลาเก็บและมีงานตั้งเวลา |
| W3 ออเดอร์ไหนล้างได้ | ลูกค้าหน้าร้าน และสำเร็จหรือยกเลิกแล้ว | ออเดอร์ที่ยังทำอยู่ต้องใช้ข้อมูลแพ้อาหารและเบอร์ |
| W4 ล้างอะไร | ชื่อ เบอร์ ผู้รับ ที่อยู่ รหัสไปรษณีย์ การแพ้อาหาร คำขอพิเศษ และข้อความในบันทึกภายใน | ชุดเดียวกับการลบลูกค้า |
| W5 เก็บอะไร | ยอดเงิน สลิป รูปตัวอย่าง ชื่อเค้ก รายละเอียดเค้ก ข้อความบนเค้ก และเหตุผลที่บันทึกไว้ | ชุดเดียวกับการลบลูกค้า **แต่สลิปและข้อความบนเค้กอาจมีชื่อคน** ถ้าต้องการให้ล้างด้วย ควรเปลี่ยนการลบลูกค้าพร้อมกัน |
| W6 ยังมีเงินค้าง | เตือนพร้อมยอด แล้วยังล้างได้ | เหมือนการลบลูกค้าตอนนี้ ถ้าตัดสินใจห้ามลบเมื่อมีเงินค้าง ให้เปลี่ยนทั้งสองที่ |
| W7 หลักฐานว่าใครล้าง | เพิ่มประวัติชนิด `EDITED` ข้อความ "ล้างข้อมูลส่วนตัวของลูกค้าหน้าร้าน" | ใช้ชนิดเดิมจึงไม่ต้องมี migration |

### ไม่ทำในแผนนี้

- แจ้งเตือนนอกหน้าออเดอร์ เช่น ในเมนูหรือหน้าแรก
- ล้างหลายออเดอร์พร้อมกัน หรือค้นจากเบอร์แล้วล้างทั้งหมด
- ลบไฟล์สลิปและรูปออกจาก storage

## PR 1: มุมมองต้องคืนเงิน (`feat/orders-to-refund`)

**ไฟล์**

- API: `order.schema.ts`, `order.filter.ts`, `order.service.ts` ใน `apps/api/src/modules/order/` และ `apps/api/tests/order.test.ts`
- หน้าเว็บ: `order.response.ts`, `order.const.ts`, `order.filters.ts`, `order.columns.tsx` ใน `apps/admin/src/features/order/` และเทสต์ `order.filters.test.ts`, `order.api.test.ts`

**รูปแบบ API**

- `ORDER_VIEWS` ทั้งสองแอปเพิ่ม `"toReturn"` ต่อจาก `"outstanding"` จึงใช้ได้ทั้ง `GET /orders?view=toReturn` และช่อง `toReturn` ใน `GET /orders/counts`
- แต่ละแถวของ `GET /orders` เพิ่ม `amountToReturn` เป็นข้อความทศนิยม 2 ตำแหน่ง ไม่มียอดคืนเป็น `"0.00"`

### งาน 1.1: API

- [x] เพิ่มในเทสต์ "ตัวกรองสถานะเงินและมุมมองค้างชำระตรงกับสูตรใน order.money ทุกแบบ" ซึ่งมีทั้งออเดอร์ยกเลิก รับพอดี รับเกิน และคืนบางส่วนอยู่แล้ว

```ts
const toReturn = expected((money) => money.amountToReturn.gt(0))
expect(toReturn.length).toBeGreaterThan(0)
expect(await idsOf({ view: "toReturn", limit: 100 })).toEqual(toReturn)
expect((await counts()).toReturn).toBe(toReturn.length)
```

- [x] เพิ่มเทสต์ "รายการบอกยอดที่ต้องคืน"

```ts
const paid = { total: "100", itemsTotal: "100" }
await seedOrder({ ...paid, status: "CANCELLED", receivedAmount: "50", refundedAmount: "20" })
await seedOrder({ ...paid, status: "COMPLETED", receivedAmount: "130.50" })
await seedOrder({ ...paid, status: "COMPLETED", receivedAmount: "100" })
await seedOrder({ ...paid, status: "CANCELLED", receivedAmount: "50", refundedAmount: "50" })
const { data } = await list()
expect(data.map(({ amountToReturn }) => amountToReturn)).toEqual(["30.00", "30.50", "0.00", "0.00"])
```

- [x] เทสต์เดิมที่เทียบทั้ง object ต้องมีช่องใหม่: `toReturn: 0` ในเทสต์ counts ทั้งสองข้อ และ `amountToReturn: "0.00"` ในเทสต์ "ส่งเฉพาะข้อมูลที่ตารางใช้"
- [x] รัน `npm --prefix apps/api run test -- order.test.ts` ต้องไม่ผ่านเพราะยังไม่มี `toReturn` และ `amountToReturn`
- [x] เพิ่ม `toReturn` ใน `viewConditions` ด้วยเงื่อนไขเดียวกับ `moneySummary`

```ts
toReturn: Prisma.sql`${NET_RECEIVED} > CASE WHEN status = 'CANCELLED' THEN 0 ELSE total END`,
```

- [x] `orderService.getAll` คำนวณ `moneySummary` ครั้งเดียวต่อแถว แล้วส่ง `paymentStatus` กับ `amountToReturn.toFixed(2)`
- [x] แก้ comment ที่ `moneySummary` ให้บอกว่า `viewConditions` ใช้สูตรเดียวกัน แล้วรันเทสต์เดิมซ้ำต้องผ่าน

### งาน 1.2: หน้าเว็บ

- [x] เพิ่มกรณีใน `order.filters.test.ts`

```ts
expect(valuesOf(getPaymentStatusOptions("toReturn"))).toEqual(["", "PARTIAL", "PAID"])
expect(valuesOf(getStatusOptions("toReturn"))).toHaveLength(7)
// ในตารางของ "มุมมอง %s ตัดตัวกรองที่ซ้ำหรือขัดกัน"
["toReturn", { paymentStatus: "UNPAID" }],
["toReturn", { paymentStatus: "REFUNDED" }],
```

- [x] เพิ่มใน `order.api.test.ts`: `counts` ที่ไม่มี `toReturn` และแถวที่ `amountToReturn` เป็นตัวเลข ต้อง parse ไม่ผ่าน และเพิ่มช่องใหม่ในข้อมูลตัวอย่างเดิม
- [x] รัน `npm --prefix apps/admin run test` ต้องไม่ผ่านเฉพาะกรณีใหม่
- [x] เพิ่ม `toReturn` ใน `ORDER_VIEWS`, `counts`, `VIEW_TEXT` ("ต้องคืนเงิน") และ `VIEW_STATUSES` (ทุกสถานะ) เพิ่ม `amountToReturn: money` ใน `listItem`
- [x] `paymentStatusesOf` กำหนดสถานะเงินต่อมุมมอง: `outstanding` ไม่มี `PAID`, `toReturn` มีเฉพาะ `PARTIAL` กับ `PAID`, ที่เหลือมีครบ
- [x] คอลัมน์สถานะเงินใน `detailColumns` แสดง `ต้องคืน {formatBaht(amountToReturn)}` เป็นบรรทัดที่สองสี `text-warning` เมื่อยอดมากกว่า 0 ตารางออเดอร์ในหน้าลูกค้าใช้คอลัมน์ชุดเดียวกันจึงได้ด้วย
- [x] รันเทสต์ซ้ำต้องผ่าน

### งาน 1.3: ตรวจและปิด PR

- [x] เปิดกับ API จริงที่ 1280 และ 1440px: แท็บทั้ง 7 ไม่ล้น, ยกเลิกออเดอร์ที่รับเงินแล้วขึ้นในแท็บ, คืนครบแล้วหายจากแท็บและจำนวนลด
- [x] ลบหัวข้อนี้จาก `docs/known-issues.md` ใน commit เดียวกัน และรันคำสั่งใน `CLAUDE.md` ครบ

## PR 2: ล้างข้อมูลลูกค้าหน้าร้าน (`feat/erase-walk-in-order`)

**ไฟล์ API** (`apps/api/src/modules/`)

- สร้าง `order/erase-order-fields.ts`: ส่วนล้างออเดอร์ที่ย้ายมาจาก `eraseCustomer`
- สร้าง `order/erase-walk-in-order.ts`: คำสั่งล้างทีละออเดอร์ และเงื่อนไขว่าล้างได้ไหม
- แก้ `customer/erase-customer.ts`, `customer/open-money.ts`, `order/order.schema.ts`, `order.route.ts`, `order.controller.ts`, `order.service.ts`
- เทสต์: สร้าง `apps/api/tests/erase-walk-in-order.test.ts` ส่วน `customer.test.ts` ต้องผ่านโดยไม่แก้

**ไฟล์หน้าเว็บ** (`apps/admin/src/features/`)

- สร้าง `order/erase-order-dialog.tsx`
- แก้ `order/order-people.tsx`, `order.api.ts`, `order.queries.ts`, `order.response.ts`, `customer/customer.open-money.ts`, `customer/index.ts` และเทสต์ที่คู่กัน

**รูปแบบ API**

- `DELETE /orders/:id/personal-data` body `{ isOpenMoneyShown?: boolean }` ค่าเริ่มต้น `false` สำเร็จตอบ 204 ใช้ `DELETE` เพราะ `requirePermission` บังคับระดับจัดการให้อยู่แล้ว
- `GET /orders/:id` เพิ่ม `personalData: { canErase: boolean } | null`
  - `null` = ไม่มีอะไรให้ล้าง คือยังไม่จบ มีลูกค้าในระบบ หรือไม่มีข้อมูลเหลือ
  - `canErase: false` = role ไม่ถึงระดับจัดการ

| กรณี | ตอบ |
|---|---|
| ไม่พบออเดอร์ | 404 |
| มี `customerId` | 409 "ออเดอร์นี้มีลูกค้าในระบบ ให้ลบข้อมูลจากหน้าลูกค้า" |
| ยังไม่จบ | 409 "ล้างไม่ได้ เพราะออเดอร์ยังไม่จบ" |
| มีเงินค้าง และ `isOpenMoneyShown` ไม่เป็น `true` | 409 "ยังไม่ได้ล้าง เพราะออเดอร์นี้ยังมีเงินค้าง กรุณาตรวจยอดล่าสุดแล้วยืนยันอีกครั้ง" |
| ล้างไปแล้ว เช่น ส่งซ้ำหลังหมดเวลา | 204 และไม่เพิ่มประวัติซ้ำ |

ไม่ต้องเก็บว่าออเดอร์ถูกล้างแล้ว เพราะดูจากข้อมูลที่เหลือได้ ถ้ามีคนเพิ่มบันทึกภายในหลังล้าง ปุ่มล้างจะกลับมาและล้างซ้ำได้ ต่างจากลูกค้าในระบบที่ลบซ้ำไม่ได้

### งาน 2.1: แยกส่วนล้างออเดอร์ออกมาใช้ร่วมกัน

- [x] ย้าย `personalFields` การ `updateMany` ทั้งสองแบบ และการล้างบันทึก `NOTE` ไปเป็นฟังก์ชันนี้ พร้อมค่าคงที่ `ERASED` และ comment เดิม

```ts
/** ผู้เรียกต้องล็อกออเดอร์แล้ว */
export const eraseOrderFields = (tx: Prisma.TransactionClient, where: Prisma.OrderWhereInput): Promise<void>
```

- [x] `eraseCustomer` เรียก `eraseOrderFields(tx, { customerId: id })`
- [x] แยกการคิดเงินค้างใน `open-money.ts` เป็นฟังก์ชันที่ `findOpenMoneyOrders` เรียกใช้ คืน `null` เมื่อไม่มียอดค้าง

```ts
export const openMoneyOf = (order: MoneyFields & { payments: PaymentFacts[] }):
  { outstanding: Decimal; amountToReturn: Decimal; pendingAmount: Decimal } | null
```

- [x] รัน `npm --prefix apps/api run test -- customer.test.ts` ต้องผ่านโดยไม่แก้เทสต์ แล้ว commit แยก

### งาน 2.2: API ล้างทีละออเดอร์

- [x] เขียนเทสต์ใน `erase-walk-in-order.test.ts` ให้ไม่ผ่านก่อน

| เทสต์ | ต้องได้ |
|---|---|
| ล้างออเดอร์ `COMPLETED` และ `CANCELLED` | ทุกช่องใน W4 และข้อความใน `NOTE` เป็น `null`, ยอดเงิน `slipPath` และเหตุผลของ `STATUS_CHANGED` คงเดิม, ออเดอร์อื่นไม่เปลี่ยน |
| ประวัติหลังล้าง | มี `EDITED` 1 รายการ ข้อความตาม W7 และ `createdById` เป็นคนที่กด |
| ส่งซ้ำ | 204 ทั้งสองครั้ง และ `EDITED` ยังมี 1 รายการ |
| `PENDING`, `CONFIRMED`, `IN_PRODUCTION`, `READY` | 409 และข้อมูลอยู่ครบ |
| ออเดอร์ที่มีลูกค้าในระบบ | 409 และข้อมูลอยู่ครบ |
| ค้างชำระ, ต้องคืน, มีสลิปรอตรวจ (แยก 3 กรณี) | ไม่ส่ง `isOpenMoneyShown` ได้ 409, ส่ง `true` ได้ 204 |
| พนักงานและครัว | 403 และข้อมูลอยู่ครบ |
| เพิ่มบันทึกหลังล้าง | `personalData` กลับเป็น `{ canErase: true }` และล้างอีกครั้งได้ |
| ล้างพร้อมกับเพิ่มบันทึก | ถ้าข้อความยังเหลือ `personalData` ต้องไม่เป็น `null` |
| `personalData` ใน `GET /orders/:id` | ผู้จัดการ `{ canErase: true }`, พนักงาน `{ canErase: false }`, ยังไม่จบหรือมีลูกค้าหรือไม่มีข้อมูลได้ `null` |

- [x] สร้างใน `erase-walk-in-order.ts`

```ts
/** ออเดอร์ที่จบแล้วของลูกค้าหน้าร้าน และยังมีข้อมูลส่วนตัวเหลือ */
export const hasErasableData = (order: ErasableOrder): boolean
export const eraseWalkInOrder = (
  actor: Actor,
  id: string,
  body: { isOpenMoneyShown: boolean },
): Promise<void>
```

`ErasableOrder` มี `status`, `customerId`, ช่องใน W4 และ `activities` (`type`, `note`) ช่องที่มีค่า "ลบแล้ว" ไม่นับว่ามีข้อมูล
ทำใน transaction เดียว: `lockOrder` ก่อน แล้วค่อยอ่านและตรวจตามลำดับในตาราง 404/409 ถ้า `hasErasableData` เป็นเท็จให้จบโดยไม่เขียน

- [x] เพิ่ม `orderSchema.erase`, route, controller และ `personalData` ใน `getById` โดย `canErase` มาจาก `hasPermission(role, "order", "manage")`
- [x] รัน `npm --prefix apps/api run test` ต้องผ่านทั้งหมด

### งาน 2.3: หน้าเว็บ

- [x] เขียนเทสต์ให้ไม่ผ่านก่อน: `detail` ที่ไม่มี `personalData` parse ไม่ผ่าน, `orderApi.erasePersonalData(id, { isOpenMoneyShown })` ส่ง `DELETE` ไป path และ body ที่ถูกต้อง, mutation สำเร็จแล้วไม่เหลือข้อมูลออเดอร์เดิมใน cache ที่ไม่ได้เปิดอยู่
- [x] `eraseOrderMutation(queryClient, orderId)` สำเร็จแล้วลบ cache ของออเดอร์ที่ไม่ได้ใช้งาน (`type: "inactive"`) และรอโหลดที่เปิดอยู่ใหม่ โหลดรายการเงินใหม่ด้วย ส่วนตอนไม่สำเร็จให้โหลดออเดอร์ใหม่ เพราะยอดค้างอาจเพิ่งเปลี่ยนหรือ API อาจล้างไปแล้ว
- [x] `describeOpenMoney` รับเฉพาะ 3 ช่องยอดเงิน และ export จาก `features/customer` เพื่อใช้กับ `order.money`
- [x] การ์ด "ลูกค้า" มีปุ่ม "ล้างข้อมูลส่วนตัว" เมื่อ `personalData` ไม่เป็น `null` ถ้า `canErase` เป็นเท็จ ปุ่มถูกปิดพร้อมข้อความ "ต้องให้ผู้จัดการหรือแอดมินล้างข้อมูล"
- [x] `EraseOrderDialog` ใช้ `DeleteDialog` เดิม
  - หัวข้อ: `ล้างข้อมูลส่วนตัวในออเดอร์ #1042 หรือไม่`
  - คำอธิบาย: "ชื่อ เบอร์ ที่อยู่ การแพ้อาหาร คำขอพิเศษ และบันทึกภายในจะถูกล้าง กู้คืนไม่ได้ ส่วนยอดเงิน สลิปโอนเงิน รายละเอียดสินค้า รูปตัวอย่างเค้ก และเหตุผลที่บันทึกไว้ยังเก็บเป็นหลักฐาน"
  - มีเงินค้าง: แสดงยอดจาก `describeOpenMoney(order.money)` และ "ล้างแล้วจะติดต่อลูกค้าเรื่องเงินไม่ได้อีก" แล้วส่ง `isOpenMoneyShown: true`
  - สำเร็จ: ปิดกล่อง แสดง "ล้างข้อมูลส่วนตัวแล้ว" และย้ายโฟกัสไปที่การ์ด เพราะปุ่มหายไป
- [x] รัน `npm --prefix apps/admin run test` ต้องผ่าน

### งาน 2.4: ตรวจและปิด PR

- [x] เปิดกับ API จริงที่ 1280 และ 1440px ด้วยบัญชีผู้จัดการและพนักงาน: ล้างออเดอร์ที่ไม่มีเงินค้าง, ล้างออเดอร์ที่ต้องคืนเงิน และเปิดออเดอร์จากรายการอีกครั้งแล้วไม่เห็นชื่อเดิม
- [x] ลบหัวข้อนี้จาก `docs/known-issues.md` และแก้แถว "ออเดอร์" ในตารางสถานะของ `README.md` ใน commit เดียวกัน
- [x] รันคำสั่งใน `CLAUDE.md` ครบ

## จุดที่ต้องดูตอนรีวิว

- ออเดอร์ยอด 0 บาทที่ยกเลิกหรือไม่มีเงินรับ ต้องไม่ขึ้นในแท็บต้องคืนเงิน (มีในเทสต์งาน 1.1)
- ยอดเงินเปลี่ยนระหว่างที่กล่องล้างข้อมูลเปิดอยู่ ต้องได้ 409 แล้วกล่องแสดงยอดล่าสุด ไม่ใช่ล้างไปเงียบ ๆ
- หมดเวลารอทั้งที่ API ล้างสำเร็จแล้ว กดซ้ำต้องไม่ขึ้น error
- การลบลูกค้าต้องทำงานเหมือนเดิมหลังแยกฟังก์ชัน (เทสต์เดิมไม่ถูกแก้)
