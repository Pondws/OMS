# Payments

Money in, money owed and money returned. Payment status describes money only; order status describes work only. They are always shown as two things.

| Page | Screens | Address |
|---|---|---|
| [Payment overview](#payment-overview) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Payments) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Payments-m) | /payments |
| [Payment history](#payment-history) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentList) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentList-m) | /payments/history |
| [Payment details](#payment-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDetail-m) | /payments/1042 |

## Payment overview

Know what came in and what to collect before goods leave.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Payments) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Payments-m)
- **Address:** /payments
- **Who:** Admin, Manager, Staff
- **Controls:** [Payments](./20-interaction-specifications.md#payments)

### Layout

| Region | Content |
|---|---|
| Header | Today, this month or custom range, บันทึกรับเงิน |
| Figures | Received with the split by method, outstanding, deposits held, refunds |
| Slips to check | Transfers waiting for someone to compare |
| Collect before handover | Orders with a balance, by date, with the share paid |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “ไม่มียอดค้าง”

### Tablet and phone

- **768 to 1023px:** Figures two by two.
- **Below 768px:** One column: received, outstanding, slips to check, then what to collect.

## Payment history

Search every movement of money.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentList) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentList-m)
- **Address:** /payments/history
- **Who:** Admin, Manager, Staff
- **Controls:** [Payments](./20-interaction-specifications.md#payments)

### Layout

| Region | Content |
|---|---|
| Tabs | ประวัติทั้งหมด, ค้างชำระ, รอตรวจสลิป |
| Filters | Search, kind, method, status, date range. Totals received and refunded for the result |
| Table | Time, number, order, kind, method, amount, status |

### Data shown

| Data | Example | Note |
|---|---|---|
| Kinds | มัดจำ, ส่วนที่เหลือ, ชำระเต็ม, คืนเงิน | Refunds have a minus sign and grey status |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **No match:** Offers to widen the dates

### Tablet and phone

- **768 to 1023px:** Method shown as an icon with a label on focus.
- **Below 768px:** Cards with the amount on the right.

## Payment details

One order's money from start to finish.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDetail-m)
- **Address:** /payments/1042
- **Who:** Admin, Manager, Staff
- **Controls:** [Payments](./20-interaction-specifications.md#payments)

### Layout

| Region | Content |
|---|---|
| Two statuses | Order status and payment status side by side, each named |
| Progress | Received and remaining, with the deposit rule |
| Entries | Deposit, balance to collect, refunds |
| Side | Price summary and proof of payment |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Refunded:** Shows what was returned, how and by whom

### Tablet and phone

- **768 to 1023px:** One column.
- **Below 768px:** บันทึกรับเงิน in the header, both statuses, then received and remaining.

## Dialogs

Screens: [PaymentDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDialogs). Controls: [Payments](./20-interaction-specifications.md#payments).

- Record full payment: method, amount, and the status that follows.
- Record deposit: checks the minimum; a manager may accept less with a reason.
- Check a slip: expected and shown amounts side by side.
- Refund: up to what was received, method, reason, and a note that the transfer itself is made outside the system.
