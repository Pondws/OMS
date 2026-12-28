# Orders

The center of the OMS. Every other module is reached from an order, and every order shows where it stands in production, payment and delivery without leaving the page.

| Page | Screens | Address |
|---|---|---|
| [Orders list](#orders-list) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders-m) | /orders |
| [Order details](#order-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail-m) | /orders/1042 |
| [Create order](#create-order) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateCustomer) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateCustomer-m) | /orders/new |
| [Configure a custom cake](#configure-a-custom-cake) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ConfigureCake) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ConfigureCake-m) | Panel over create or edit order |
| [Configure a product set](#configure-a-product-set) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ConfigureSet) | Panel over create or edit order |

## Orders list

Find an order, or work through a group of them.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders-m)
- **Address:** /orders
- **Who:** Admin, Manager, Staff
- **Controls:** [Orders list](./20-interaction-specifications.md#orders-list)

### Layout

| Region | Content |
|---|---|
| Header | Title, what the list is sorted by, ส่งออก, สร้างออเดอร์ |
| Saved views | ทั้งหมด, รอยืนยัน, ต้องส่งวันนี้, ค้างชำระ, กำลังผลิต, เสร็จแล้ว, each with a count |
| Filters | Search, type, order status, payment status, fulfillment, required date range. Active filters appear as removable chips with the result count |
| Table | Sorted by required date, soonest first |
| Footer | Range shown, rows per page, page numbers |

### Data shown

| Data | Example | Note |
|---|---|---|
| Order number | #1042 | Links to the order |
| Customer | สมใจ ใจดี | – |
| Order date | 18 ธ.ค. | Hidden on tablet |
| Required date | 20 ธ.ค. 16:00 | Default sort. Red with a warning icon when past and not finished |
| Order type | Swatch and word | One type; mixed orders show the first item's type and the items column says how many more |
| Items | เค้กสั่งทำ 2 ปอนด์ +1 | First item and how many more |
| Total | ฿1,430 | Right aligned |
| Payment status | ◐ ชำระบางส่วน | Circle and colored text, never a filled badge |
| Order status | กำลังผลิต | Tinted badge |
| Fulfillment | จัดส่ง or รับที่ร้าน | Icon and word |

### Rules

- Selecting rows swaps the filter row for the bulk bar (see the board "OrdersBulk"): ยืนยันออเดอร์, สร้างงานผลิต, พิมพ์ใบงาน, ส่งออก, เลิกเลือก. An action skips the orders it can't apply to and names them afterwards.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “ยังไม่มีออเดอร์” with สร้างออเดอร์
- **No match:** Names the filter that removes the most rows and offers to take it out

### Tablet and phone

- **768 to 1023px:** Order date, type, items and fulfillment leave the table. Filters wrap to two rows.
- **Below 768px:** Each order is a card: number, customer, status, required date, fulfillment, total. Filters open as a bottom sheet whose button says แสดง 24 ออเดอร์. Selection starts with a long press or เลือก in the menu.

## Order details

Everything about one order, and its next step.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail-m)
- **Address:** /orders/1042
- **Who:** Admin, Manager, Staff. Kitchen roles see the job card instead
- **Controls:** [Order details](./20-interaction-specifications.md#order-details)

### Layout

| Region | Content |
|---|---|
| Header | Number, order status, payment status, customer, channel and time ordered. พิมพ์, แก้ไข, อื่น ๆ, and one primary button for the next step |
| Progress | Six steps: รับออเดอร์, ยืนยันแล้ว, กำลังผลิต, ตรวจคุณภาพ, พร้อมส่ง, สำเร็จ |
| Allergy alert | Shown whenever the customer or order names an allergy. It can't be dismissed |
| Main column | Items, payment, activity |
| Side column | Delivery or pickup, production, customer, internal notes |

### Data shown

| Data | Example | Note |
|---|---|---|
| Item | Photo, name, type, SKU, variant, quantity, price | – |
| Custom cake | Size, shape, flavor, filling, cream and color, decoration, each with its added price | – |
| Cake message | สุขสันต์วันเกิดคุณแม่ | Large, on its own pale yellow panel, so it is never missed or retyped |
| Reference images, special instructions | 2 photos, no nuts of any kind | Photos open full size |
| Pricing | Items ฿1,470, discount −฿100, delivery ฿60, total ฿1,430 | – |
| Deposit and balance | ฿715 received, ฿715 due | Balance in the warning color while something is due |
| Payment history | Method, time, reference | – |
| Activity | Who did what and when, newest first | Can't be edited |

### Rules

- The primary button depends on status: ยืนยันออเดอร์, สร้างงานผลิต, ส่งตรวจคุณภาพ, ออกส่ง or มอบสินค้า. Finished and cancelled orders have none.
- A change of status is offered only to the steps allowed from here. Steps that are not possible yet are visible, disabled, and say why.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Loading:** Header first, then the two columns
- **Error:** Order not found: says so, with a search field and a link back to the list
- **Cancelled:** Grey banner with who, when and why. Everything becomes read only except notes and refund

### Tablet and phone

- **768 to 1023px:** One column: delivery and production move above payment.
- **Below 768px:** Header actions in one row, primary button fixed at the bottom beside โทร. Delivery summary comes first, then items, payment, activity. The progress shows the current step only.

## Create order

Take an order by phone, chat or at the counter without missing anything the kitchen needs.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateCustomer) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateCustomer-m)
- **Address:** /orders/new
- **Who:** Admin, Manager, Staff
- **Controls:** [Create order](./20-interaction-specifications.md#create-order)

### Layout

| Region | Content |
|---|---|
| Step 1 ลูกค้า | Search by name or phone, add a new customer, or continue as a walk-in. Order channel |
| Step 2 สินค้า | Items in the order, product search with type filter, special instructions. Board: CreateItems |
| Step 3 วันและวิธีรับ | Delivery or pickup, calendar, time slots, address. Board: CreateFulfil |
| Step 4 ชำระเงินและตรวจสอบ | Discount, deposit, full or no payment, method, amount, full review. Board: CreateReview |
| Order summary | Beside every step: customer, items, discount, delivery, total |

### Rules

- The draft saves itself after each change and shows the time. Leaving and returning continues where it stopped, for 7 days.
- Dates before the earliest possible day are struck through, and the page says which item decides it: เค้กสั่งทำใช้เวลา 2 วัน เร็วสุดคือ 22 ธ.ค.
- Full days can be opened by a manager, who must give a reason.
- Going back never clears later steps. If an earlier change makes a later answer impossible, that answer is marked and asked again.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** Next is never disabled. Pressing it marks the missing answers and moves to the first
- **Success:** Opens the new order with the toast “สร้างออเดอร์ #1049 แล้ว”

### Tablet and phone

- **768 to 1023px:** Summary moves under the form.
- **Below 768px:** One step per page. The total and ถัดไป stay at the bottom; tapping the total opens the summary.

## Configure a custom cake

Answer the questions of one cake template and see the price at once.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ConfigureCake) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ConfigureCake-m)
- **Address:** Panel over create or edit order
- **Who:** Admin, Manager, Staff
- **Controls:** [Configure cake or set](./20-interaction-specifications.md#configure-cake-or-set)

### Layout

| Region | Content |
|---|---|
| Panel | Template name and start price, one block per question, photos, running total, เพิ่มในออเดอร์ |

### Rules

- Questions come from the cake template, so two cakes can ask different things. See 07-custom-cake-configuration.md.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** Required questions without an answer are marked, and the panel scrolls to the first

### Tablet and phone

- **768 to 1023px:** Panel takes 70% of the width.
- **Below 768px:** Full screen, total fixed at the bottom.

## Configure a product set

Choose flavors, swaps and the card message for a set.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ConfigureSet)
- **Address:** Panel over create or edit order
- **Who:** Admin, Manager, Staff
- **Controls:** [Configure cake or set](./20-interaction-specifications.md#configure-cake-or-set)

### Layout

| Region | Content |
|---|---|
| Panel | How many choices remain, each included item with its type (fixed, swappable, customizable), card message, set price |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** The unfinished item is marked in red and the panel scrolls to it

### Tablet and phone

- **768 to 1023px:** Panel takes 70% of the width.
- **Below 768px:** Full screen.

## Dialogs

Screens: [OrderDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDialogs). Controls: [Order details](./20-interaction-specifications.md#order-details).

- Confirm order: warns when no deposit is in, and lets the person continue after ticking a box.
- Update status: shows allowed next steps and what else will change.
- Cancel order: reason, refund and wasted stock; focus starts on ไม่ยกเลิก.
- Duplicate: copies customer, items and options; date and payment start over.
- Create production job: items, date, finish time, priority, staff.
- More menu.


## Order status and payment status

Two separate facts, in two different looks. Order status is a tinted badge. Payment status is a circle that fills up, with colored text and no background.

| Order status | Meaning | Can go to | Who |
|---|---|---|---|
| รอยืนยัน | Received, not yet promised | ยืนยันแล้ว, ยกเลิก | Staff |
| ยืนยันแล้ว | Promised to the customer | กำลังผลิต, รอยืนยัน, ยกเลิก | Staff |
| กำลังผลิต | At least one job has started | ตรวจคุณภาพ, ยืนยันแล้ว, ยกเลิก | Kitchen starts it; managers move back or cancel |
| ตรวจคุณภาพ | All jobs wait for the check | พร้อมส่งหรือรับ, กำลังผลิต | Kitchen |
| พร้อมส่งหรือรับ | Checked and packed | สำเร็จ, กำลังผลิต | Staff, drivers |
| สำเร็จ | Handed over, nothing due | – | Set by delivery or pickup |
| ยกเลิก | Stopped | – | See D-O07 |

| Payment status | Meaning |
|---|---|
| ○ ยังไม่ชำระ | Nothing received |
| ◐ ชำระบางส่วน | Something received, something due |
| ● ชำระแล้ว | Nothing due |
| ● คืนเงินแล้ว (grey) | Everything received was returned |

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Confirmed: confirm
  Confirmed --> Production: first job starts
  Production --> Check: all jobs sent to check
  Check --> Production: check failed
  Check --> Ready: check passed
  Ready --> Completed: handed over and paid
  Pending --> Cancelled
  Confirmed --> Cancelled
  Production --> Cancelled: manager
```

Payment can happen at any point, so it never appears as a step in the order's progress. Only two rules join them: confirming without a deposit gives a warning, and goods with money due are handed over only after payment or with a manager's reason.
