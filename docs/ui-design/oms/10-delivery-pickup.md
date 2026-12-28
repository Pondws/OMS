# Delivery and pickup

One schedule for both, because the same cakes leave from the same counter at the same hours.

| Page | Screens | Address |
|---|---|---|
| [Today](#today) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery-m) | /delivery |
| [Delivery calendar](#delivery-calendar) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryCalendar) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryCalendar-m) | /delivery/calendar |
| [Delivery list](#delivery-list) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryList) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryList-m) | /delivery/list |
| [Delivery details](#delivery-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDetail-m) | /delivery/1042 |
| [Pickup details](#pickup-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PickupDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PickupDetail-m) | /delivery/1041 |

## Today

Run the day's handovers in order of time.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery-m)
- **Address:** /delivery
- **Who:** Admin, Manager, Staff. Kitchen can view
- **Controls:** [Delivery and pickup](./20-interaction-specifications.md#delivery-and-pickup)

### Layout

| Region | Content |
|---|---|
| Header | Day switch, จัดการรอบเวลา |
| Filters | Search, all, delivery or pickup, driver |
| Time table | One row per time. Delivery on the left, pickup on the right. The next row is marked ถัดไป |
| Card | Order, customer, area, driver, fee, status, next action |

### Rules

- Each card offers only the next step: ออกส่ง when ready, มอบสินค้า for pickup, นัดใหม่ after a failure.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “วันนี้ไม่มีนัดส่งหรือรับ” with the next day that has some

### Tablet and phone

- **768 to 1023px:** Same two columns, names wrap.
- **Below 768px:** One column by time; delivery and pickup cards carry an icon and word.

## Delivery calendar

See which time slots are filling up.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryCalendar) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryCalendar-m)
- **Address:** /delivery/calendar
- **Who:** Same
- **Controls:** [Delivery and pickup](./20-interaction-specifications.md#delivery-and-pickup)

### Layout

| Region | Content |
|---|---|
| Week grid | Days across, time slots down. Each cell shows booked against limit and the first order |
| Month | Daily totals only |

### Rules

- A full slot can't be chosen in the shop or in create order. The page says so and links to the setting.

### Tablet and phone

- **768 to 1023px:** Same grid, order names hidden.
- **Below 768px:** One card per day with its slots and numbers. Full slots are red and say 4/4.

## Delivery list

Search any delivery or pickup, past or future.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryList) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryList-m)
- **Address:** /delivery/list
- **Who:** Same
- **Controls:** [Delivery and pickup](./20-interaction-specifications.md#delivery-and-pickup)

### Layout

| Region | Content |
|---|---|
| Filters | Search, method, status, driver, date range |
| Table | Appointment, order, customer, method, area, driver, status |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **No match:** Offers to widen the dates

### Tablet and phone

- **768 to 1023px:** Driver leaves the table.
- **Below 768px:** Cards.

## Delivery details

Get the right cake to the right door, and record it.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDetail-m)
- **Address:** /delivery/1042
- **Who:** Admin, Manager, Staff. Drivers see their own
- **Controls:** [Delivery and pickup](./20-interaction-specifications.md#delivery-and-pickup)

### Layout

| Region | Content |
|---|---|
| Header | Status, customer, time. เลื่อนนัด, ส่งไม่สำเร็จ, ยืนยันส่งแล้ว |
| Progress | นัดแล้ว, กำลังเตรียม, พร้อมแล้ว, กำลังส่ง, ส่งแล้ว |
| Main | Address and route, delivery notes, items to bring with a tick for each |
| Side | Amount to collect, recipient with call and LINE, driver and fee, history |

### Rules

- The map is drawn as an example. เปิดแผนที่ opens the device's own map app.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Failed:** The reason and photo replace the progress, and the primary button becomes นัดใหม่

### Tablet and phone

- **768 to 1023px:** Side column moves below the address.
- **Below 768px:** Address, notes and items first, then the amount to collect. โทร and ส่งแล้ว stay at the bottom.

## Pickup details

Hand over the right cake at the counter.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PickupDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PickupDetail-m)
- **Address:** /delivery/1041
- **Who:** Admin, Manager, Staff
- **Controls:** [Delivery and pickup](./20-interaction-specifications.md#delivery-and-pickup)

### Layout

| Region | Content |
|---|---|
| Check before handing over | Order number in large type, name, and three checks |
| Location | Where the cake is kept: ตู้เย็น 1 ชั้น B |
| Items and payment | What they ordered, what is still due |
| No-show | Call, or record that nobody came, an hour after the time |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Success:** Status รับแล้ว, and the order becomes สำเร็จ when nothing is due

### Tablet and phone

- **768 to 1023px:** Same, one column.
- **Below 768px:** Primary button at the bottom.

## Dialogs

Screens: [DeliveryDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDialogs). Controls: [Delivery and pickup](./20-interaction-specifications.md#delivery-and-pickup).

- Reschedule: only dates and times with room, reason, message to the customer.
- Failed delivery: reason, then what happens next.
- Damage report: item, type, level, at least one photo, and remake, refund or price cut.
- Proof of delivery: collect what is due, recipient, photo or signature.
- Assign driver: shows each one's stops.


## Delivery and pickup status

| Status | Delivery | Pickup | Next |
|---|---|---|---|
| นัดแล้ว (Scheduled) | Yes | Yes | กำลังเตรียม, when production starts |
| กำลังเตรียม (Preparing) | Yes | Yes | พร้อมแล้ว, after the quality check |
| พร้อมแล้ว (Ready) | Yes | Yes | กำลังส่ง or รับแล้ว |
| กำลังส่ง (Out for delivery) | Yes | – | ส่งแล้ว, ส่งไม่สำเร็จ |
| ส่งแล้ว (Delivered) | Yes | – | End |
| รับแล้ว (Picked up) | – | Yes | End |
| ส่งไม่สำเร็จ (Failed) | Yes | When nobody comes | เลื่อนนัด, or cancel |
| เลื่อนนัด (Rescheduled) | Yes | Yes | Returns to the status the goods are in, on the new day |
