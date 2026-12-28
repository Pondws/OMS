# User flows

18 flows, from the first order to a refund. Round boxes are where a flow starts and ends; diamonds are questions. Every control named here is specified in [20](./20-interaction-specifications.md).

| | Flow | Who |
|---|---|---|
| F-01 | [Create Order](#f-01-create-order) | Staff |
| F-02 | [Confirm Order](#f-02-confirm-order) | Staff |
| F-03 | [Edit Order](#f-03-edit-order) | Staff; managers after production starts |
| F-04 | [Record Deposit](#f-04-record-deposit) | Staff |
| F-05 | [Record Full Payment](#f-05-record-full-payment) | Staff, drivers on delivery |
| F-06 | [Create Product](#f-06-create-product) | Manager |
| F-07 | [Create Product Variant](#f-07-create-product-variant) | Manager |
| F-08 | [Configure Custom Cake Options](#f-08-configure-custom-cake-options) | Manager |
| F-09 | [Create Product Set](#f-09-create-product-set) | Manager |
| F-10 | [Adjust Inventory](#f-10-adjust-inventory) | Manager, kitchen |
| F-11 | [Create Production Task](#f-11-create-production-task) | Staff, manager |
| F-12 | [Assign Staff](#f-12-assign-staff) | Manager, kitchen lead |
| F-13 | [Complete Production](#f-13-complete-production) | Kitchen |
| F-14 | [Schedule Delivery](#f-14-schedule-delivery) | Staff |
| F-15 | [Complete Pickup](#f-15-complete-pickup) | Staff |
| F-16 | [Handle Failed Delivery](#f-16-handle-failed-delivery) | Driver, staff |
| F-17 | [Cancel Order](#f-17-cancel-order) | Staff before production; managers after |
| F-18 | [Process Refund](#f-18-process-refund) | Manager, admin |

## How they connect

```mermaid
flowchart LR
  A[Create order] --> B[Confirm order]
  B --> C[Create job]
  C --> D[Assign staff]
  D --> E[Complete production]
  E --> F{Delivery or pickup}
  F --> G[Schedule delivery]
  F --> H[Complete pickup]
  G --> I([Completed])
  H --> I
  G --> J[Handle failed delivery] --> G
  P[Record deposit or payment] -.-> B
  P -.-> I
```

## F-01 Create Order

- **Who:** Staff
- **Starts:** สร้างออเดอร์ on the dashboard, orders or a customer
- **Screens:** [CreateCustomer](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateCustomer), [CreateItems](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateItems), [CreateFulfil](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateFulfil), [CreateReview](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateReview)
- **Ends:** Order details opens. Status รอยืนยัน, or ยืนยันแล้ว when confirmed at once.

```mermaid
flowchart TD
A([Create order]) --> B{Saved draft?}
B -->|Continue| C[Last step]
B -->|New| D[1 Customer]
D -->|Not found| E[Add customer] --> F
D --> F[2 Items]
F --> G{Has options?}
G -->|Yes| H[Configure cake, set or variant] --> F
G -->|No| F
F --> I[3 Date and method]
I --> J{Slot has room?}
J -->|No| K[Choose another, or manager opens it] --> I
J -->|Yes| L[4 Payment and review]
L --> M{Still available at this price?}
M -->|No| N[Name what changed] --> L
M -->|Yes| O([Order created])
```

**Other paths**

- Walk-in: no name, pickup only.
- Someone else takes the last slot: the order stays in the form and step 3 opens with the slot marked.
- Connection lost: the draft is kept on the device; สร้างออเดอร์ waits until online.

## F-02 Confirm Order

- **Who:** Staff
- **Starts:** Primary button on an order with status รอยืนยัน
- **Screens:** [OrderDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail), [OrderDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDialogs)
- **Ends:** Status ยืนยันแล้ว, undo for 5 seconds.

```mermaid
flowchart TD
A([Order waiting]) --> B[Confirm]
B --> C{Deposit received?}
C -->|Yes| D[Create jobs now?]
C -->|No| E[Warning, tick to continue]
E --> D
D -->|Yes| F[Jobs in the queue]
D -->|Later| G([Confirmed])
F --> G
```

**Other paths**

- Online order with a deposit: confirmed automatically when the setting is on.
- The day filled up meanwhile: a manager is asked to allow it, or the date is changed.

## F-03 Edit Order

- **Who:** Staff; managers after production starts
- **Starts:** แก้ไข on the order
- **Screens:** [OrderDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail), [CreateItems](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateItems), [CreateReview](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateReview)
- **Ends:** The order shows the change, and the activity says what was before.

```mermaid
flowchart TD
A([Edit]) --> B{Production started?}
B -->|No| C[Change items, date or address]
B -->|Yes| D{Manager?}
D -->|No| E([Ask a manager])
D -->|Yes| F[Kitchen sees what changed] --> C
C --> G{New total?}
G -->|Higher| H[Balance grows]
G -->|Lower than paid| I[Offer a refund]
G -->|Same| J
H --> J([Saved, change in activity])
I --> J
```

**Other paths**

- A new date moves the job and frees the old slot.
- Two people edit at once: the second is told who saved, and compares before saving.

## F-04 Record Deposit

- **Who:** Staff
- **Starts:** Step 4 of create order, or บันทึกรับเงิน
- **Screens:** [CreateReview](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateReview), [PaymentDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDialogs)
- **Ends:** Payment status ชำระบางส่วน. The order can be confirmed.

```mermaid
flowchart TD
A([Record deposit]) --> B[Method and amount]
B --> C{At least the minimum?}
C -->|Yes| E
C -->|No| D{Manager gives a reason?}
D -->|No| B
D -->|Yes| E{Method}
E -->|Cash| F([Saved])
E -->|Transfer| G[Attach slip, wait for check]
E -->|PromptPay| H[Show QR] --> I{Received?}
I -->|Yes| F
I -->|Expired| H
G --> F
```

**Other paths**

- Slip not attached yet: saved as waiting and listed under slips to check.

## F-05 Record Full Payment

- **Who:** Staff, drivers on delivery
- **Starts:** บันทึกรับเงิน on order, payment, delivery or pickup
- **Screens:** [PaymentDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDialogs), [PaymentDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDetail)
- **Ends:** Payment status ชำระแล้ว. Order status does not change.

```mermaid
flowchart TD
A([Record payment]) --> B[Balance is filled in]
B --> C[Choose method]
C --> D{Amount equals balance?}
D -->|Yes| E([Paid])
D -->|Less| F([Partially paid, new balance])
D -->|More| G[Error: above the balance] --> B
```

**Other paths**

- Slip shows another amount: ยอดไม่ตรง records what was really received.
- Cash: change is calculated from the amount handed over.

## F-06 Create Product

- **Who:** Manager
- **Starts:** สร้างสินค้า
- **Screens:** [Products](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Products), [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm)
- **Ends:** Toast with ดูหน้าร้าน.

```mermaid
flowchart TD
A([Create product]) --> B[Name and type]
B --> C{Type}
C -->|Fixed cake| D[Variants]
C -->|Custom cake| E[Choose a template]
C -->|Set| F[Opens the set form]
C -->|Bakery| G[Price and stock]
D --> H[Images, price, availability]
E --> H
G --> H
H --> I{Ready to sell?}
I -->|No| J([Saved as draft])
I -->|Yes| K([On sale])
```

**Other paths**

- Name exists already: the other product is shown before continuing.

## F-07 Create Product Variant

- **Who:** Manager
- **Starts:** จัดการตัวเลือก in the product form
- **Screens:** [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm), [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [ProductDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductDialogs)
- **Ends:** The product form shows the number of variants and how many are on sale.

```mermaid
flowchart TD
A([Variants]) --> B[Add a group]
B --> C[Shows how many rows it creates]
C --> D{Over 100?}
D -->|Yes| E[Suggest an option group] --> B
D -->|No| F[Set SKU, price, image]
F --> G{Image for each?}
G -->|No| H[Product cover is used]
G -->|Yes| I
H --> I[Choose the default]
I --> J([Saved])
```

**Other paths**

- Removing a value used in open orders: those orders keep it; it is only taken off sale.

## F-08 Configure Custom Cake Options

- **Who:** Manager
- **Starts:** เค้กสั่งทำ in the menu
- **Screens:** [CakeOptions](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeOptions), [CakeTemplate](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeTemplate), [CakePreview](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakePreview), [CakeDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeDialogs)
- **Ends:** New orders use the new questions. Existing orders keep theirs.

```mermaid
flowchart TD
A([Option groups]) --> B[Create or edit a group]
B --> C{Used by several templates?}
C -->|Yes| D[Name them, confirm]
C -->|No| E
D --> E[Open a template]
E --> F[Add the question, set order]
F --> G[Narrow answers, required, limit]
G --> H[Rules for what can't be combined]
H --> I{Every required question can be answered?}
I -->|No| H
I -->|Yes| J[Try it in the preview]
J -->|Not right| F
J --> K([In use])
```

**Other paths**

- An answer runs out: turn it off in the group, and it is disabled everywhere with a reason.

## F-09 Create Product Set

- **Who:** Manager
- **Starts:** สร้างเซ็ต
- **Screens:** [Sets](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Sets), [SetForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetForm), [SetPreview](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPreview)
- **Ends:** The set appears in the list and in create order.

```mermaid
flowchart TD
A([Create set]) --> B[Fixed or customizable]
B --> C[Add products and quantities]
C --> D{Customizable?}
D -->|Yes| E[Fixed, swappable or customizable for each]
D -->|No| F
E --> F[Set the price]
F --> G{Above separate price?}
G -->|Yes| H[Warning] --> F
G -->|No| I[Preview]
H --> I
I --> J([On sale])
```

**Other paths**

- An included product is taken off sale later: the set is paused and shown under needs attention.

## F-10 Adjust Inventory

- **Who:** Manager, kitchen
- **Starts:** ปรับสต็อก
- **Screens:** [Inventory](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory), [InventoryDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDialogs), [Movements](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Movements)
- **Ends:** Quantity, value and status change, and the movement names the person.

```mermaid
flowchart TD
A([Adjust]) --> B[Choose item, enter the count]
B --> C{Difference over 50%?}
C -->|No| E([Saved as a movement])
C -->|Yes| D[Show value lost, ask for a second count]
D -->|Count again| B
D -->|Confirmed| E
```

**Other paths**

- Stock changed while counting: the page shows both numbers and asks again.

## F-11 Create Production Task

- **Who:** Staff, manager
- **Starts:** สร้างงานผลิต on an order, or สร้างงาน on the board
- **Screens:** [OrderDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDialogs), [ProductionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDialogs), [ProductionBoard](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard)
- **Ends:** The job is on the board with its order number.

```mermaid
flowchart TD
A([Create job]) --> B{From an order?}
B -->|Yes| C[Choose items]
B -->|No| D[Choose product and quantity]
C --> E[Date, finish time, priority]
D --> E
E --> F{Day has room?}
F -->|No| G[Another day, or a manager allows it] --> E
F -->|Yes| H{Someone assigned?}
H -->|Yes| I([Scheduled])
H -->|No| J([Pending])
```

**Other paths**

- Finish time after the handover: error, with the latest possible time.

## F-12 Assign Staff

- **Who:** Manager, kitchen lead
- **Starts:** มอบหมาย on a job, or จัดคิว
- **Screens:** [ProductionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDialogs), [ProductionBoard](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard)
- **Ends:** The card shows the people, and they get a notification.

```mermaid
flowchart TD
A([Assign]) --> B[See each person's load]
B --> C[Choose one or more]
C --> D{Over capacity or day off?}
D -->|Yes| E[Warning, can continue]
D -->|No| F
E --> F([Assigned and told])
```

**Other paths**

- The person is deactivated later: their open jobs must be handed over first.

## F-13 Complete Production

- **Who:** Kitchen
- **Starts:** ส่งตรวจ on the card or job
- **Screens:** [ProductionDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail), [ProductionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDialogs)
- **Ends:** Job เสร็จแล้ว, stock deducted, order พร้อมส่งหรือรับ when everything is done.

```mermaid
flowchart TD
A([Job in progress]) --> B[Tick the steps]
B --> C[Send to quality check]
C --> D[Check message, color, size, allergy, packing]
D --> E{All good?}
E -->|No| F[Reason] --> B
E -->|Yes| G[Take a photo]
G --> H([Completed])
H --> I{Other jobs left in the order?}
I -->|Yes| J([Order stays in production])
I -->|No| K([Order ready])
```

**Other paths**

- Stock is lower than the recipe: the job completes, and the item is flagged for a count.
- Undo works until the message is closed, and returns the stock.

## F-14 Schedule Delivery

- **Who:** Staff
- **Starts:** Step 3 of create order, or the delivery schedule
- **Screens:** [CreateFulfil](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateFulfil), [Delivery](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery), [DeliveryDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDialogs)
- **Ends:** The stop is on the schedule with slot, fee and driver.

```mermaid
flowchart TD
A([Delivery needed]) --> B[Address]
B --> C{Inside the area?}
C -->|No| D[Pickup, or outside carrier]
C -->|Yes| E[Fee shown]
E --> F[Day and slot]
D --> F
F --> G[Assign a driver, now or later]
G --> H([Scheduled])
H --> I[Ready after quality check]
I --> J[Send out] --> K([Out for delivery])
```

**Other paths**

- Reschedule: the old slot is freed and the job time moves with it.
- No driver yet: the stop is marked, and ออกส่ง asks for one.

## F-15 Complete Pickup

- **Who:** Staff
- **Starts:** มอบสินค้า on the schedule
- **Screens:** [Delivery](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery), [PickupDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PickupDetail), [PaymentDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDialogs)
- **Ends:** Delivery status รับแล้ว, order สำเร็จ.

```mermaid
flowchart TD
A([Customer arrives]) --> B[Find by number or phone]
B --> C[Check name, cake and extras]
C --> D{Money due?}
D -->|Yes| E[Record payment] --> F
D -->|No| F[Hand over]
F --> G([Picked up, order completed])
```

**Other paths**

- Nobody comes: after 1 hour, call, then record it and reschedule.
- The customer finds a mistake: open a damage report and choose the fix.

## F-16 Handle Failed Delivery

- **Who:** Driver, staff
- **Starts:** ส่งไม่สำเร็จ
- **Screens:** [DeliveryDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDetail), [DeliveryDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDialogs)
- **Ends:** The reason, photo and next step are on the order. A manager is told.

```mermaid
flowchart TD
A([Can't deliver]) --> B[Choose the reason]
B --> C{Goods damaged?}
C -->|Yes| D[Damage report with photo]
D --> E{Fix}
E -->|Remake| F[Urgent job]
E -->|Refund| G[Refund]
E -->|Price cut| H[Balance changes]
C -->|No| I{Next step}
I -->|New time| J[Reschedule]
I -->|Back to shop| K[Where it is kept]
F --> J
J --> L([Rescheduled])
K --> M([Waiting for a decision])
G --> N([Order closed])
```

**Other paths**

- No signal: the report is kept on the phone and sent later; the stop shows รอส่งข้อมูล.

## F-17 Cancel Order

- **Who:** Staff before production; managers after
- **Starts:** ยกเลิกออเดอร์ in the menu
- **Screens:** [OrderDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail), [OrderDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDialogs), [PaymentDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDialogs)
- **Ends:** Order, jobs and delivery are cancelled and the slot is free. Payment changes only through a refund.

```mermaid
flowchart TD
A([Cancel]) --> B{Production started?}
B -->|Yes| C{Manager or admin?}
C -->|No| D([Not allowed, says who can])
C -->|Yes| E
B -->|No| E[Reason]
E --> F[Record used ingredients as waste?]
F --> G{Money received?}
G -->|Yes| H[Refund now or later]
G -->|No| I
H --> I([Cancelled])
```

**Other paths**

- Already sent out or handed over: cancelling is not offered; use refund or damage report.

## F-18 Process Refund

- **Who:** Manager, admin
- **Starts:** คืนเงิน on order or payment
- **Screens:** [PaymentDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDetail), [PaymentDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDialogs)
- **Ends:** The refund appears in history with a minus sign. Order status does not change.

```mermaid
flowchart TD
A([Refund]) --> B[Full or partial]
B --> C{Not more than received?}
C -->|No| B
C -->|Yes| D[Method and reason]
D --> E[Make the transfer at the bank]
E --> F[Record the refund]
F --> G{Everything returned?}
G -->|Yes| H([Refunded])
G -->|No| I([Partially paid])
```

**Other paths**

- Later: the refund waits under needs attention until it is recorded.
