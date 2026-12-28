# Customers

Who orders, what they like and what must never go in their cake.

| Page | Screens | Address |
|---|---|---|
| [Customer list](#customer-list) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Customers) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Customers-m) | /customers |
| [Customer details](#customer-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CustomerDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CustomerDetail-m) | /customers/somjai |

## Customer list

Find a customer quickly, usually by phone number.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Customers) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Customers-m)
- **Address:** /customers
- **Who:** Admin, Manager, Staff
- **Controls:** [Customers](./20-interaction-specifications.md#customers)

### Layout

| Region | Content |
|---|---|
| Header | Number of customers, new this month, นำเข้า, ส่งออก, เพิ่มลูกค้า |
| Filters | Search by name, phone or email, tag, last order, sort |
| Table | Name, phone, email, total orders, total spending, last order, tags |

### Data shown

| Data | Example | Note |
|---|---|---|
| Tags | ประจำ, องค์กร, ใหม่, ส่งประจำ, แพ้ถั่ว | Allergy tags use the error tone so they stand out |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “ยังไม่มีลูกค้า” with add and import
- **No match:** Offers to add the searched name or number as a new customer

### Tablet and phone

- **768 to 1023px:** Email leaves the table.
- **Below 768px:** Cards with name, phone, orders and total.

## Customer details

Know the person before answering the phone.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CustomerDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CustomerDetail-m)
- **Address:** /customers/somjai
- **Who:** Admin, Manager, Staff
- **Controls:** [Customers](./20-interaction-specifications.md#customers)

### Layout

| Region | Content |
|---|---|
| Header | Name, tags, customer since, usual channel. โทร, แก้ไข, สร้างออเดอร์ |
| Allergy alert | Repeated on every order and job card |
| Main | Spending summary with six months, order history, internal notes, activity |
| Side | Important dates, contact, addresses with a default |

### Rules

- Birthdays show as day and month with days remaining. No year or age is asked for.
- Notes say clearly that only staff can see them.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** No orders yet: spending is replaced by สร้างออเดอร์แรก

### Tablet and phone

- **768 to 1023px:** Side column moves below spending.
- **Below 768px:** Contact buttons and allergy first, then spending, orders, notes, dates and addresses.

## Dialogs

Screens: [CustomerDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CustomerDialogs). Controls: [Customers](./20-interaction-specifications.md#customers).

- Add customer: an existing phone number offers that customer instead of a duplicate.
- Edit customer.
- Add address: checks whether the shop delivers there and shows the fee.
