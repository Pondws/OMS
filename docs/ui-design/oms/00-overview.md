# Cake Shop OMS: overview

The complete interface design of the order management system. Design only: nothing here is application code, and building waits for approval.

**See it:** [all screens on one canvas](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK). Screens link to each other, so the main paths can be clicked through.

## What it is for

A bakery that sells four kinds of things, each with its own way of working:

| Type | Color | What makes it different |
|---|---|---|
| เค้กสำเร็จรูป (Fixed cake) | Pink | Variants of size and flavor |
| เค้กสั่งทำ (Custom cake) | Butter yellow | Questions, photos, a message, days of lead time |
| เซ็ตของขวัญ (Set or gift set) | Peach | Several products in one, some of them changeable |
| เบเกอรีและอื่น ๆ (Bakery and other) | Sage | Ready today, sold by the piece |

## The work it supports

```mermaid
flowchart LR
  A[Order] --> B[Confirm] --> C[Production] --> D[Quality check] --> E[Ready] --> F[Pickup or delivery] --> G([Completed])
  P[Payment] -.-> B
  P -.-> F
```

Payment runs beside the work, not inside it. A deposit usually comes before confirmation and the balance before handover.

## Design principles

1. **Time leads.** Lists start with what is due first, not what was created last.
2. **The next step is one button.** Each record offers the single action that moves it on. Everything else is in a menu.
3. **Layout follows the work.** Schedules are calendars, production is a board, stock starts with what runs out, sets are cards. Tables are for comparing many records.
4. **Two statuses, two looks.** Work is a tinted badge, money is a filling circle.
5. **Pastels name product types.** They never mean status, and there is rarely more than one in a place.
6. **Say what happens.** Dialogs show the result before saving, and buttons name the action and the amount.
7. **Undo before confirm.** Questions are kept for what can't be reversed.

## Files

| File | Content |
|---|---|
| [01](./01-navigation-architecture.md), [02](./02-app-shell.md) | Menu, addresses, access, and the frame around every page |
| [03](./03-dashboard.md) | Dashboard |
| [04](./04-orders.md) | Orders |
| [05](./05-products.md) | Products |
| [06](./06-product-sets.md) | Product sets and gift sets |
| [07](./07-custom-cake-configuration.md) | Custom cake configuration |
| [08](./08-inventory.md) | Inventory |
| [09](./09-production.md) | Production |
| [10](./10-delivery-pickup.md) | Delivery and pickup |
| [11](./11-customers.md) | Customers |
| [12](./12-discounts-promotions.md) | Discounts and promotions |
| [13](./13-payment-management.md) | Payments |
| [14](./14-staff-permissions.md) | Staff and permissions |
| [15](./15-reports-analytics.md) | Reports and analytics |
| [16](./16-notifications.md) | Notifications |
| [17](./17-settings.md) | Settings |
| [18](./18-design-system-components.md) | 49 components |
| [19](./19-user-flows.md) | 18 user flows |
| [20](./20-interaction-specifications.md) | 308 controls |
| [product-master-data](./product-master-data/01-product-master-data-overview.md) | Categories, tags, variant attributes and options, add-ons, and how products use them. 10 files |
| [21](./21-responsive-guidelines.md), [22](./22-ui-states-accessibility.md) | Desktop, tablet, phone, states and accessibility |
| [PAGE-INVENTORY](./PAGE-INVENTORY.md), [COMPONENT-INVENTORY](./COMPONENT-INVENTORY.md) | Everything in a list |
| [DESIGN-DECISIONS](./DESIGN-DECISIONS.md) | Why, what is still open, and the consistency review |

For the OMS, these files replace [04-oms-ui-specification.md](../04-oms-ui-specification.md) and the OMS parts of 09 to 13. Brand, tokens and the storefront stay where they were.

## The sample data

Every screen shows the same bakery on Sunday 20 December 2569 at 14:30. Order #1042 can be followed through all modules: a 2 pound custom cake for สมใจ ใจดี, ฿1,430, half paid, made as JOB-311 and delivered at 16:00. Names, numbers and prices are invented. Company, tax and bank details are left as blanks in square brackets.

Some boards show a later moment on purpose: the delivery details show #1042 after it left at 15:52.
