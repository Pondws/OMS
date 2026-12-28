# UI wireflows

> **For the OMS, use [the oms folder](./oms/00-overview.md).** It replaces the OMS wireflows here. Statuses, roles and pages changed there.

**Status:** proposed, design only. Which control leads to which screen or state.

For layouts, see the wireframes in [04](./04-oms-ui-specification.md#wireframes) and [05](./05-ecommerce-ui-specification.md#wireframes). Every control, including those not drawn here, is listed in [12-interaction-specifications.md](./12-interaction-specifications.md).

## How to read

| Shape | Means |
|---|---|
| Box | A page, or a page in a new state |
| Six-sided box, `OV-00` | Something over the page: dialog, sheet, drawer, menu or popover |
| Diamond | A check |
| Text on an arrow | The control that is clicked |
| Dotted arrow | Happens without a click |

Under each drawing, a table walks through it: what the person does, then exactly what the screen shows. Names and numbers are samples.

## List

| Wireflow | Covers | Flows |
|---|---|---|
| [W-01](#w-01-browse-and-search) | Browse and search | [E-01](./10-user-flows.md#e-01-browse-for-a-cake), [E-02](./10-user-flows.md#e-02-search-filter-and-sort) |
| [W-02](#w-02-choose-options-and-add-to-cart) | Choose options and add to cart | [E-03](./10-user-flows.md#e-03-choose-options-and-add-to-cart) |
| [W-03](#w-03-design-a-custom-cake) | Design a custom cake | [E-04](./10-user-flows.md#e-04-design-a-custom-cake) |
| [W-04](#w-04-personalize-a-set) | Personalize a set | [E-05](./10-user-flows.md#e-05-personalize-a-gift-set) |
| [W-05](#w-05-cart-checkout-and-payment) | Cart, checkout and payment | [E-06](./10-user-flows.md#e-06-review-and-change-the-cart), [E-07](./10-user-flows.md#e-07-check-out), [E-08](./10-user-flows.md#e-08-pay-for-an-order), [E-10](./10-user-flows.md#e-10-sign-in-register-or-stay-a-guest) |
| [W-06](#w-06-account-and-tracking) | Account and tracking | [E-09](./10-user-flows.md#e-09-track-an-order), [E-11](./10-user-flows.md#e-11-cancel-an-order), [E-12](./10-user-flows.md#e-12-order-again), [E-13](./10-user-flows.md#e-13-manage-details-and-addresses) |
| [W-07](#w-07-oms-shell-and-alerts) | OMS shell and alerts | [O-01](./10-user-flows.md#o-01-start-the-day) |
| [W-08](#w-08-products-options-and-variants) | Products, options and variants | [O-02](./10-user-flows.md#o-02-create-a-product), [O-03](./10-user-flows.md#o-03-edit-or-retire-a-product), [O-04](./10-user-flows.md#o-04-configure-options-and-variants), [O-05](./10-user-flows.md#o-05-configure-a-custom-cake) |
| [W-09](#w-09-product-sets) | Product sets | [O-06](./10-user-flows.md#o-06-create-and-manage-a-set) |
| [W-10](#w-10-create-an-order) | Create an order | [O-07](./10-user-flows.md#o-07-create-an-order-for-a-customer), [O-17](./10-user-flows.md#o-17-manage-customers) |
| [W-11](#w-11-order-payment-and-changes) | Order, payment and changes | [O-08](./10-user-flows.md#o-08-process-an-order), [O-09](./10-user-flows.md#o-09-handle-payments), [O-10](./10-user-flows.md#o-10-change-or-cancel-an-order) |
| [W-12](#w-12-stock-and-ingredients) | Stock and ingredients | [O-11](./10-user-flows.md#o-11-adjust-stock), [O-12](./10-user-flows.md#o-12-manage-ingredients) |
| [W-13](#w-13-production) | Production | [O-13](./10-user-flows.md#o-13-make-the-cakes), [O-14](./10-user-flows.md#o-14-plan-capacity) |
| [W-14](#w-14-delivery-and-pickup) | Delivery and pickup | [O-15](./10-user-flows.md#o-15-deliver-an-order), [O-16](./10-user-flows.md#o-16-hand-over-a-pickup) |
| [W-15](#w-15-customers-and-discounts) | Customers and discounts | [O-17](./10-user-flows.md#o-17-manage-customers), [O-18](./10-user-flows.md#o-18-run-a-discount) |
| [W-16](#w-16-staff-reports-and-settings) | Staff, reports and settings | [O-19](./10-user-flows.md#o-19-manage-staff-and-permissions), [O-20](./10-user-flows.md#o-20-read-a-report), [O-21](./10-user-flows.md#o-21-change-shop-settings) |

## W-01 Browse and search

```mermaid
flowchart LR
Home[Home] -->|"Category tile, occasion chip"| List[Product listing]
Home -->|"เริ่มออกแบบ"| Build[Custom cake builder]
Home -->|"Product card"| PDP[Product detail]
Any[Any page] -->|"Search"| S{{OV-42 Search}}
S -->|"Enter, suggestion"| List
S -->|"Product"| PDP
List -->|"Filter, phone"| F{{OV-43 Filters}}
F -->|"แสดง 24 รายการ"| List
List -->|"Sort"| O{{OV-44 Sort}} --> List
List -->|"Set card"| Set[Set detail]
List -->|"Product card"| PDP
PDP -->|"Browser back"| List
List -->|"No match: ออกแบบเค้กเอง"| Build
Any -->|"Menu, phone"| N{{OV-41 Menu drawer}} -->|"Link"| List
```

| On | The person | The screen |
|---|---|---|
| Home | Clicks the "วันเกิด" chip | Product listing with the chip "วันเกิด" set and 24 results |
| Product listing, desktop | Clicks "เค้กสั่งทำ" under Category | Grid dims, then shows 8 results; a second chip appears; the address changes |
| Product listing, phone | Taps "กรอง" | OV-43 slides up with current choices ticked |
| OV-43 | Ticks a price range | The button changes to "แสดง 6 รายการ"; the list behind doesn't change yet |
| OV-43 | Taps the button | Sheet closes; 6 results; button reads "กรอง (3)" |
| Product listing | Opens a card, then goes back | Same filters, same place, same loaded items |

## W-02 Choose options and add to cart

```mermaid
flowchart LR
PDP[Product detail] -->|"Photo"| V{{OV-46 Photo viewer}} -->|"Close"| PDP
PDP -->|"Option answer"| P2[Price, photo and date updated]
P2 -->|"เพิ่มลงตะกร้า"| Q{All answered?}
Q -->|No| Err[Question marked and focused] --> P2
Q -->|Yes| A{{OV-45 Added to cart}}
A -->|"ดูตะกร้า"| Cart[Cart]
A -->|"เลือกซื้อต่อ"| PDP
```

| On | The person | The screen |
|---|---|---|
| Product detail | Lands on the page | Nothing is chosen for required options; price reads "เริ่มต้น ฿690"; the add button is active |
| Product detail | Chooses "2 ปอนด์" | Edge, tint and check; price becomes ฿1,040; date may move; "3 ปอนด์" reads "หมดสำหรับวันที่เลือก" |
| Product detail | Clicks "เพิ่มลงตะกร้า" with flavor missing | Page scrolls to "รสชาติ", with "กรุณาเลือกรสชาติ"; nothing is added |
| Product detail | Chooses a flavor and clicks again | Button shows progress; cart count 1 becomes 2; OV-45 opens |
| OV-45 | Clicks "ดูตะกร้า" | Cart, with the new item first |

## W-03 Design a custom cake

```mermaid
flowchart LR
In[Menu or Home] --> D{Draft?}
D -->|Yes| C{{OV-49 Continue draft}}
D -->|No| S1[1 Size]
C -->|"ออกแบบต่อ"| Last[Last step]
C -->|"เริ่มใหม่"| S1
S1 -->|"ถัดไป"| S2[2 Flavor] -->|"ถัดไป"| S3[3 Cream and color] -->|"ถัดไป"| S4[4 Decoration] -->|"ถัดไป"| S5[5 Message] -->|"ถัดไป"| S6[6 Review]
Last --> S6
S6 -->|"แก้ไข"| Sx[Chosen step] -->|"กลับไปตรวจสอบ"| S6
S6 -->|"เริ่มใหม่"| R{{OV-50 Start over}} -->|"ล้างทั้งหมด"| S1
S6 -->|"เพิ่มลงตะกร้า"| A{{OV-45 Added to cart}} -->|"ดูตะกร้า"| Cart[Cart]
```

| On | The person | The screen |
|---|---|---|
| Step 1 | Chooses "2 ปอนด์" | Drawing grows; total ฿1,090; "ถัดไป" was already active |
| Step 2 | Clicks "ถัดไป" without a flavor | Stays; "กรุณาเลือกรสชาติ" by the question; focus on the first flavor |
| Step 4 | Chooses a fourth decoration where 3 is the limit | The rest are already disabled: "เลือกได้สูงสุด 3 อย่าง" |
| Step 4 | Uploads 2 photos, one fails | One tile is done; the other shows "ลองอีกครั้ง" |
| Any step, phone | Taps "ดูสรุป" | OV-48 with choices and prices; "แก้ไข" goes to that step |
| Step 6 | Changes size to "1 ปอนด์", which can't hold the message | Step 5 is marked; "ข้อความยาวเกินไปสำหรับขนาดนี้" |
| Step 6 | Clicks "เพิ่มลงตะกร้า" | OV-45; the draft is cleared |

## W-04 Personalize a set

```mermaid
flowchart LR
Set[Set detail] -->|"เปลี่ยน"| Sw{{OV-47 Swap}}
Set -->|"ปรับแต่ง"| Cu{{OV-47 Customize}}
Sw -->|"ใช้ตัวเลือกนี้"| Set2[Row and price updated]
Cu -->|"ใช้ตัวเลือกนี้"| Set2
Sw -->|"Close"| Set
Set2 -->|"เพิ่มลงตะกร้า"| Q{All finished?}
Q -->|No| M[First unfinished row marked] --> Cu
Q -->|Yes| A{{OV-45 Added to cart}} --> Cart[Cart]
```

| On | The person | The screen |
|---|---|---|
| Set detail | Lands on the page | Four rows; the cake row says "ปรับแต่งได้, ยังไม่ได้เลือก" |
| Set detail | Clicks "เปลี่ยน" on cookies | OV-47 with 3 choices; the included one is selected |
| OV-47 | Chooses the almond cookies, "+฿40" | Button becomes "ใช้ตัวเลือกนี้ +฿40" |
| OV-47 | Clicks the button | Row shows almond cookies; total goes up by 40 |
| Set detail | Clicks "เพิ่มลงตะกร้า" | "เหลืออีก 1 รายการ"; the cake row is marked and its button focused |

## W-05 Cart, checkout and payment

```mermaid
flowchart LR
Cart[Cart] -->|"แก้ไข"| Item[Product, builder or set] -->|"อัปเดตตะกร้า"| Cart
Cart -->|"ลบ"| U[Row gone, undo toast] -->|"เลิกทำ"| Cart
Cart -->|"ชำระเงิน"| Co[Checkout]
Co -->|"เข้าสู่ระบบ"| Si[Sign in and register] --> Co
Co -->|"Pay"| R{Result}
R -->|Slot taken| Sl[Section 4 open, rest kept] --> Co
R -->|Card refused| Ca[Reason by the method] --> Co
R -->|Item sold out| Cart
R -->|Order made| Ok[Order confirmation]
Ok -->|"อัปโหลดสลิป"| Wait[รอตรวจสลิป]
Ok -->|"สร้าง QR ใหม่"| Ok
Ok -->|"ติดตามออเดอร์"| T[Track an order]
```

| On | The person | The screen |
|---|---|---|
| Cart | Clicks "ลบ" | Row folds away; total updates; toast "ลบแล้ว เลิกทำ" for 5 seconds |
| Cart | Opens a cart whose price changed | Row marked "ราคาเปลี่ยนจาก ฿690 เป็น ฿720" with "รับราคาใหม่"; checkout waits |
| Checkout | Finishes section 1 | It folds to "สมใจ, 081…  แก้ไข"; section 2 opens; focus on its heading |
| Checkout | Chooses "รับที่ร้าน" | Address section leaves; the shop address shows; delivery fee becomes 0 |
| Checkout | Chooses 24 December | Slots show skeletons, then 6 slots; 2 read "เต็มแล้ว" |
| Checkout | Clicks "ชำระ ฿1,530" with no slot | List on top: "เลือกเวลารับสินค้า" as a link; section 4 opens |
| Checkout | Clicks again when complete | Button reads "กำลังส่งคำสั่งซื้อ" and locks; then Order confirmation |
| Order confirmation, PromptPay | Pays in the bank app | Badge changes from "รอชำระเงิน" to "ชำระแล้ว" by itself |
| Order confirmation, PromptPay | Waits too long | QR fades; "QR หมดอายุ" with "สร้าง QR ใหม่" |

## W-06 Account and tracking

```mermaid
flowchart LR
H[Header account] -->|Signed out| Si[Sign in and register]
H -->|Signed in| M{{OV-54 Account menu}}
M --> P[Profile]
M --> L[Order history]
M --> Ad[Saved addresses]
L -->|"Order card"| D[Order details]
L -->|"สั่งอีกครั้ง"| Cart[Cart]
D -->|"ยกเลิกออเดอร์"| X{{OV-52 Cancel order}} -->|"Confirm"| D2[Badge: ยกเลิก]
D -->|"ชำระเงิน"| Ok[Order confirmation]
Ad -->|"เพิ่ม, แก้ไข"| A{{OV-51 Address}} -->|"บันทึก"| Ad
Ad -->|"ลบ"| Del{{OV-53 Delete address}} --> Ad
Ft[Footer] --> T[Track an order] -->|"ชำระเงิน"| Ok
```

| On | The person | The screen |
|---|---|---|
| Track an order | Types a number and phone that don't match | "ไม่พบออเดอร์ ตรวจสอบเลขออเดอร์และเบอร์โทร"; both fields keep their text |
| Track an order | Types them correctly | The form folds; status, progress, date and items show |
| Order details | Clicks "ยกเลิกออเดอร์" | OV-52 names the order and the refund; focus is on "เก็บออเดอร์ไว้" |
| OV-52 | Chooses a reason and confirms | Dialog closes; badge "ยกเลิก"; history gains a line; the cancel button leaves |
| Order history | Clicks "สั่งอีกครั้ง" where one item is gone | Cart opens with the rest and a note: "คุกกี้เนยสดไม่มีขายแล้ว" |

## W-07 OMS shell and alerts

```mermaid
flowchart LR
L[Sign in] -->|"เข้าสู่ระบบ"| D[Dashboard]
L -->|"ลืมรหัสผ่าน"| Fp[Email, then link sent] --> Np[Set password] --> D
D -->|"Alert bell"| Al{{OV-03 Alerts}} -->|"Alert"| R[Its record]
D -->|"Search"| S{{OV-04 Results}} -->|"Result"| R
D -->|"Avatar"| Ac{{OV-02 Account menu}} -->|"ออกจากระบบ"| L
D -->|"Menu, phone"| N{{OV-01 Drawer}} -->|"Item"| P[Chosen area]
D -->|"2 งานล่าช้า"| B[Production board, late filter]
D -->|"3 สลิปรอตรวจ"| O[Order list, slips view]
P -->|"Filter, phone"| Fi{{OV-05 Filters}} -->|"แสดงผล"| P
P -.->|"Session ends"| Se{{OV-36 Session ended}} -->|"Sign in"| P
```

| On | The person | The screen |
|---|---|---|
| Sign in | Types a wrong password | "อีเมลหรือรหัสผ่านไม่ถูกต้อง" above the button; password is empty and focused |
| Dashboard | Clicks "3 สลิปรอตรวจ" | Order list on the "สลิปรอตรวจ" tab with 3 rows |
| Any page | Types "1042" in search | OV-04 lists order #1042 first; Enter opens it |
| Any form | Session ends, then clicks "บันทึก" | OV-36 asks for the password; after signing in the save goes on |

## W-08 Products, options and variants

```mermaid
flowchart LR
PL[Product list] -->|"สร้างสินค้า"| PF[Create or edit product]
PL -->|"Row"| PD[Product detail] -->|"แก้ไข"| PF
PL -->|"..."| RM{{OV-07 Row menu}} -->|"ทำสำเนา"| PF
RM -->|"ลบ"| C{{OV-18 Confirm}} -->|"ลบสินค้านี้"| PL
RM -->|"ลบ, in use"| U{{OV-34 In use}} -->|"ปิดใช้งานแทน"| PL
PF -->|"เพิ่มกลุ่มตัวเลือก"| G{{OV-32 Choose group}} -->|"Group"| VT[Variant table built]
G -->|"สร้างกลุ่มใหม่, new tab"| OG[Option groups]
OG -->|"บันทึก, in use"| Af{{OV-35 Affects products}} --> OG
VT --> PF
PF -->|"ยกเลิก, changed"| Un{{OV-17 Unsaved}} -->|"ออกโดยไม่บันทึก"| PL
PF -->|"บันทึก"| PD
```

| On | The person | The screen |
|---|---|---|
| Create or edit product | Chooses type "Custom" | Sections change to the builder's steps: size, flavor, cream, decoration, message |
| Create or edit product | Adds the group "ขนาด" | Three values, all ticked; three variant rows appear, highlighted |
| Create or edit product | Adds "รสชาติ" with 4 values | The table grows to 12 rows; prices already typed are kept where the size matches |
| Create or edit product | Unticks "3 ปอนด์", which has stock | OV-18: "มีสต็อก 4 ชิ้น" and what will happen |
| Create or edit product | Clicks "บันทึก" with 2 prices missing | List on top: "ราคา 2 แถว"; the first cell is focused |
| Create or edit product | Saves with no photo | Toast "บันทึกแล้ว ยังไม่เปิดขาย: เพิ่มรูปอย่างน้อย 1 รูป" |
| Option groups | Renames a value used by 12 products | OV-35 lists them; "บันทึกทั้งหมด 12 สินค้า" |

## W-09 Product sets

```mermaid
flowchart LR
SL[Set list] -->|"สร้างเซ็ต"| SF[Create or edit set]
SF -->|"เพิ่มสินค้า"| Row[New item row]
Row -->|"รวมในเซ็ต"| Fix[No more fields]
Row -->|"เปลี่ยนได้"| Sw[Swap choices and added price]
Row -->|"ปรับแต่งได้"| Op[Questions to leave open]
Fix --> Pr[Set price and saving]
Sw --> Pr
Op --> Pr
Pr -->|"บันทึก"| SL
SL -->|"Sold out warning"| SF
SL -->|"ลบ"| C{{OV-18 Confirm}} --> SL
```

| On | The person | The screen |
|---|---|---|
| Create or edit set | Adds a cake | Row joins as "รวมในเซ็ต"; separate total ฿690 |
| Create or edit set | Changes the rule to "ปรับแต่งได้" | The cake's questions appear with checkboxes; unticked ones ask for a fixed answer |
| Create or edit set | Types a set price of 900, separate total 1,050 | "ประหยัด ฿150" |
| Create or edit set | Clicks "บันทึก" with one item | "เพิ่มสินค้าอย่างน้อย 2 ชิ้น"; the search is focused |

## W-10 Create an order

```mermaid
flowchart LR
Top[Top bar] -->|"สร้างออเดอร์"| N[Create order]
CP[Customer profile] -->|"สร้างออเดอร์"| N
N -->|"เพิ่มลูกค้าใหม่"| Cu{{OV-15 New customer}} --> N
N -->|"เพิ่มสินค้า"| It{{OV-14 Add item}}
It -->|"เพิ่มในออเดอร์"| N
It -->|"เพิ่มและเลือกต่อ"| It
N -->|"Full day"| Fd{{OV-16 Full day}} -->|"รับเพิ่ม"| N
Fd -->|"เลือกวันอื่น"| N
N -->|"Leave"| Un{{OV-17 Unsaved}}
N -->|"สร้างออเดอร์"| OD[Order details]
```

| On | The person | The screen |
|---|---|---|
| Create order | Types "081" | Two customers; choosing one fills name, phone and addresses; an allergy note shows in yellow |
| OV-14 | Chooses a custom cake | The same questions as the shop, on one page |
| OV-14 | Clicks "เพิ่มในออเดอร์" with cream missing | The question is marked; the sheet stays open |
| Create order | Chooses a full day | OV-16: "วันนี้มี 12 งาน จากที่รับได้ 12" |
| Create order | Clicks "สร้างออเดอร์" | Order details with toast "สร้างออเดอร์ #1042 แล้ว" |

## W-11 Order, payment and changes

```mermaid
flowchart LR
OL[Order list] -->|"Row"| OD[Order details]
OD -->|"ตรวจสลิป"| Sl{{OV-09 Review slip}}
Sl -->|"ยืนยันยอด"| Pd[ชำระแล้ว, ยืนยันแล้ว]
Sl -->|"ไม่ผ่าน"| Up[ยังไม่ชำระ]
OD -->|"บันทึกรับเงิน"| Rp{{OV-13 Record payment}} --> Pd
Pd -->|"เริ่มผลิต"| Mk[กำลังผลิต]
Mk -->|"พร้อมส่ง"| Rd[พร้อมส่งหรือรับ]
Rd -->|"ออกส่ง"| Ot[กำลังจัดส่ง]
Rd -->|"มอบสินค้า"| Ho{{OV-28 Hand over}} --> Fi[สำเร็จ]
Ot -->|"ส่งแล้ว"| De{{OV-26 Delivered}} --> Fi
OD -->|"..."| Me{{OV-08 Order menu}}
Me -->|"เปลี่ยนวัน"| Cd{{OV-10 Change date}} --> OD
Me -->|"ยกเลิก"| Cx{{OV-11 Cancel}} -->|"Paid"| Rf{{OV-12 Refund}} --> Xx[ยกเลิก]
Cx -->|"Unpaid"| Xx
Me -->|"คืนเงิน"| Rf
OD -->|"Photo"| Ph{{OV-31 Photo viewer}} -->|"Close"| OD
```

| On | The person | The screen |
|---|---|---|
| Order details | Clicks "ตรวจสลิป" | OV-09: slip on the left; ฿1,530, name and time on the right |
| OV-09 | Clicks "ยืนยันยอด" | Dialog closes; payment "ชำระแล้ว"; order "ยืนยันแล้ว"; main button becomes "เริ่มผลิต" |
| OV-09 | Clicks "ไม่ผ่าน" | Reasons appear in the dialog; the button stays disabled until one is chosen |
| Order details | Clicks "เริ่มผลิต" | Badge "กำลังผลิต"; toast "ส่งเข้าครัวแล้ว ดูบอร์ด"; main button becomes "พร้อมส่ง" |
| Order details | Clicks "พร้อมส่ง" while a job is unfinished | OV-18 lists "เค้กสั่งทำ: กำลังแต่ง" |
| OV-08 | Opens it during production as sales | "ยกเลิกออเดอร์" is disabled: "เริ่มผลิตแล้ว ติดต่อผู้จัดการ" |
| OV-11 | Confirms with a reason on a paid order | OV-12 opens with the full paid amount filled in |

## W-12 Stock and ingredients

```mermaid
flowchart LR
I[Inventory overview] -->|"Row"| S{{OV-19 Stock sheet}}
I -->|"Tab"| G[Ingredient list]
G -->|"เพิ่มวัตถุดิบ"| A{{OV-20 Ingredient}} --> G
G -->|"Row"| S
S -->|"บันทึก"| S2[Number and history updated]
S -->|"Another row, amount typed"| U{{OV-17 Unsaved}}
S -->|"ดูทั้งหมด"| M[Stock movements]
M -->|"Order number"| O[Order details]
PD[Product detail] -->|"ปรับสต็อก"| S
```

| On | The person | The screen |
|---|---|---|
| Inventory overview | Clicks "ใกล้หมด 5" | List filters to 5 rows, lowest first |
| Inventory overview | Clicks a row | OV-19 opens at the side; the row stays highlighted; the table still works |
| OV-19 | Chooses "รับเข้า" and types 10 | "3 เป็น 13" under the field |
| OV-19 | Clicks "บันทึก" | Number 13 in the sheet and the row; badge changes to "มีสินค้า"; history gains a line |
| OV-19 | Saves after a sale changed the number | "สต็อกเปลี่ยนระหว่างแก้ไข ตอนนี้มี 2"; the result becomes "2 เป็น 12" |

## W-13 Production

```mermaid
flowchart LR
B[Production board] -->|"Card"| J{{OV-21 Job sheet}}
J -->|"เปิดเต็มหน้า"| PD[Production details]
B -->|"Stage menu"| M{{OV-22 Move job}} --> B2[Card in the new column, undo]
B -->|"Drag"| B2
B -->|"People"| S{{OV-23 Assign}} --> B
B2 -->|"Done, steps open"| C{{OV-18 Confirm}} --> B
B -->|"ปฏิทิน"| Ca[Production calendar]
B -->|"งานของฉัน"| T[My tasks] -->|"Job"| PD
Ca -->|"Day"| D{{OV-24 Day jobs}}
D -->|"ปรับจำนวนที่รับได้"| Cp{{OV-25 Day capacity}} --> Ca
D -->|"เปิดบอร์ด"| B
```

| On | The person | The screen |
|---|---|---|
| Production board | Drags a card from "รอคิว" to "กำลังอบ" | Card lands; counts change 4 to 3 and 2 to 3; toast with "เลิกทำ" |
| Production board, phone | Taps "ย้ายไปกำลังอบ" | Card leaves this tab; the next tab's count goes up |
| Production board | Moves the last job to "เสร็จแล้ว" | Toast "ออเดอร์ #1042 พร้อมส่งแล้ว" |
| My tasks | Ticks the last step | "ย้ายไปขั้นถัดไปไหม" with "ย้าย" and "ยังก่อน" in the row |
| Production calendar | Clicks a day marked "เต็ม" | OV-24 lists 12 jobs, with "ปรับจำนวนที่รับได้" |

## W-14 Delivery and pickup

```mermaid
flowchart LR
S[Delivery and pickup schedule] -->|"Card"| D[Delivery details]
S -->|"Driver"| S
S -->|"ออกส่ง"| Ot[กำลังจัดส่ง]
Ot -->|"ส่งแล้ว"| De{{OV-26 Delivered}} -->|"ยืนยันส่งแล้ว"| Ok[ส่งแล้ว]
D -->|"ส่งไม่สำเร็จ"| Fa{{OV-27 Could not deliver}}
Fa -->|"นัดใหม่"| Cd{{OV-10 Change date}} --> S
Fa -->|"นำกลับร้าน"| Rd[พร้อมส่งหรือรับ]
S -->|"มอบสินค้า"| Ho{{OV-28 Hand over}}
Ho -->|"Balance due"| Rp{{OV-13 Record payment}} --> Ho
Ho -->|"มอบสินค้าแล้ว"| Pk[รับแล้ว]
Ho -->|"ไม่มารับ"| Ns[ไม่มารับ]
```

| On | The person | The screen |
|---|---|---|
| Schedule | Clicks "ออกส่ง" with no driver | "เลือกคนส่งก่อน"; the driver field is focused |
| Delivery details, phone | Taps "ส่งแล้ว" | OV-26: receiver name, photo, and "เก็บเงิน ฿500" if a balance is due |
| OV-26 | Confirms with no signal | "บันทึกไว้แล้ว จะส่งเมื่อมีสัญญาณ"; badge shows a waiting mark |
| Schedule, pickup | Types "1039" | One card; "มอบสินค้า" is active because it is ready |
| Schedule, pickup | Looks at an order still being made | "มอบสินค้า" is disabled: "ยังผลิตไม่เสร็จ: กำลังแต่ง" |

## W-15 Customers and discounts

```mermaid
flowchart LR
CL[Customer list] -->|"เพิ่มลูกค้า"| N{{OV-15 New customer}} --> CP[Customer profile]
CL -->|"Row"| CP
CP -->|"แก้ไข"| E{{OV-33 Edit customer}} --> CP
CP -->|"Order row"| O[Order details]
CP -->|"สร้างออเดอร์"| N2[Create order]
DL[Discount list] -->|"สร้างส่วนลด"| DF[Create or edit discount] -->|"บันทึก"| DL
DL -->|"..."| RM{{OV-07 Row menu}} -->|"พัก"| DL
RM -->|"ทำสำเนา"| DF
DF -->|"Dates"| Dt{{OV-06 Date range}} --> DF
```

| On | The person | The screen |
|---|---|---|
| OV-15 | Types a phone already used | "เบอร์นี้เป็นของ สมใจ" with "ใช้คนนี้" |
| Customer profile | Adds an allergy note | It shows at the top of the profile and on new orders |
| Create or edit discount | Chooses percent and types 10 | "ลด 10% สำหรับสินค้าทั้งหมด เริ่ม 1 ม.ค." |
| Discount list | Clicks "พัก" in the row menu | Badge "พักอยู่"; toast with "เลิกทำ" |

## W-16 Staff, reports and settings

```mermaid
flowchart LR
S[Staff list] -->|"เชิญพนักงาน"| I{{OV-29 Invite}} --> S
S -->|"Row"| P[Staff profile] -->|"บันทึก, role changed"| C{{OV-30 Permission change}} --> P
P -->|"ปิดการเข้าใช้"| X{{OV-18 Confirm}} --> P
S -->|"Roles tab"| R[Roles and permissions] -->|"บันทึก"| C2{{OV-30 Permission change}} --> R
Re[Any report] -->|"Dates"| D{{OV-06 Date range}} --> Re
Re -->|"Row"| L[List behind it]
Re -->|"Report tab"| Re
St[Store profile] -->|"Tab"| G[General settings]
G -->|"Tab"| Di[Display preferences]
G -->|"Leave, changed"| U{{OV-17 Unsaved}}
```

| On | The person | The screen |
|---|---|---|
| Staff profile | Changes role from sales to kitchen | "จะเห็น: การผลิต. จะไม่เห็น: ลูกค้า, ออเดอร์" |
| Staff profile | Clicks "บันทึก" | OV-30 repeats the change; confirming shows a toast |
| Sales report | Chooses a range with no sales | "ไม่มียอดขายในช่วงนี้" with "ขยายช่วงเวลา" |
| General settings | Sets cake lead time to 2 days | "ลูกค้าจะเห็นวันที่เร็วสุดเป็น 22 ธ.ค." |

## Overlay rules

All 50 overlays are defined in [12-interaction-specifications.md](./12-interaction-specifications.md#overlays).

```mermaid
stateDiagram-v2
  [*] --> Open: control clicked
  Open --> Working: confirm or save
  Working --> Closed: success
  Working --> Open: failure, reason shown
  Open --> Asking: close with typed data
  Asking --> Open: keep editing
  Asking --> Closed: leave
  Open --> Closed: cancel, Escape, close
  Closed --> [*]: focus returns
```

- One dialog at a time. A dialog may follow another, such as cancel then refund, but never sits on top of it.
- A menu, popover or OV-17 may open over a sheet.
- Phones turn dialogs and popovers into bottom sheets.
- Dropdowns close after a choice. Pickers that allow several choices stay open until "เสร็จ".
