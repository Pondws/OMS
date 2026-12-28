# Discounts and promotions

Codes and automatic discounts, written so anyone can tell what the customer gets.

| Page | Screens | Address |
|---|---|---|
| [Discount list](#discount-list) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Discounts) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Discounts-m) | /discounts |
| [Create or edit discount](#create-or-edit-discount) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountForm-m) | /discounts/new |
| [Discount details](#discount-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountDetail-m) | /discounts/dec100 |

## Discount list

See what is running and how much it costs.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Discounts) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Discounts-m)
- **Address:** /discounts
- **Who:** Admin, Manager. Staff can view
- **Controls:** [Discounts](./20-interaction-specifications.md#discounts)

### Layout

| Region | Content |
|---|---|
| Header | Discount given this month against the sales it touched, สร้างส่วนลด |
| Tabs | ทั้งหมด 9, กำลังใช้ 3, ตั้งเวลาไว้ 2, ปิดอยู่ 1, หมดอายุ 3 |
| Cards | Code or name, status, benefit, condition, dates, use against limit, on and off, copy, edit |

### Data shown

| Data | Example | Note |
|---|---|---|
| Promotion status | กำลังใช้, ตั้งเวลาไว้, ปิดอยู่, หมดอายุ | From dates and the switch; never set directly |

### Rules

- Cards read like the coupon a customer would see. The dashed line is the only decoration.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “ยังไม่มีส่วนลด” with สร้างส่วนลด

### Tablet and phone

- **768 to 1023px:** Two cards per row.
- **Below 768px:** One card per row.

## Create or edit discount

Set a discount without surprises.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountForm-m)
- **Address:** /discounts/new
- **Who:** Admin, Manager
- **Controls:** [Discounts](./20-interaction-specifications.md#discounts)

### Layout

| Region | Content |
|---|---|
| Discount | Percentage with an optional cap, or fixed amount |
| How it is used | Coupon code, or automatic |
| Applies to | Everything, categories, or chosen products |
| Conditions | Minimum order, total uses, uses per customer |
| Dates | Start, optional end |
| Side column | The discount in one sentence, a price example, overlaps with other discounts |

### Rules

- Discounts never add up unless the shop allows it. The customer uses one code per order.
- Once used, the type and amount can't change. ทำสำเนา makes a new one.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** Code already exists; end before start; percentage over 100

### Tablet and phone

- **768 to 1023px:** Side column moves below.
- **Below 768px:** One column; the sentence and price example come last, just above บันทึก.

## Discount details

Judge whether it worked.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountDetail-m)
- **Address:** /discounts/dec100
- **Who:** Admin, Manager. Staff can view
- **Controls:** [Discounts](./20-interaction-specifications.md#discounts)

### Layout

| Region | Content |
|---|---|
| Figures | Uses, sales with the code, total discount, new customers |
| Uses per day, conditions, orders that used it | – |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** Not used yet: figures at 0 and the code ready to copy

### Tablet and phone

- **768 to 1023px:** One column.
- **Below 768px:** One column, orders as cards.
