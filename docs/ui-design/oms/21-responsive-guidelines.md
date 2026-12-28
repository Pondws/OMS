# Responsive guidelines

The same work in three sizes. Content moves or changes shape; it is not made smaller.

| | Phone 320 to 767px | Tablet 768 to 1023px | Desktop 1024px and up |
|---|---|---|---|
| Where it is used | Counter, car, kitchen | Kitchen, counter | Office |
| Navigation | Button opens a full menu | Icon sidebar | Full sidebar, can be collapsed |
| Search | Icon, full screen | Icon, dialog | Field, dialog |
| Page margin | 16px | 24px | 24px |
| Columns | 1 | 1 or 2 | 2 or 3 |
| Primary action | Fixed at the bottom on records and forms | In the header | In the header |
| Tables | Cards | Fewer columns | All columns |
| Filters | One sheet | Wrap to two rows | One row |
| Drawer | Full screen | 60 to 70% | 480 or 640px |
| Dialog | Full screen, or sheet for questions | Centered | Centered |
| Control height | 44px, kitchen 48px | 44px | 36px |

Example: [Orders on desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders), [tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders-t), [phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders-m).

## Navigation

The phone menu ([Menu-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Menu-m)) has the same groups, order and counts as the sidebar. There is no bottom tab bar: thirteen modules don't fit, and the bottom belongs to the page's main action.

## Tables

1. Below 1024px, columns leave in the order named in each page's specification. Name, date, status and amount always stay.
2. Below 768px each row is a card: name and status on the first line, when and how on the second, money on the right.
3. Short tables with numbers to compare (ingredients, time slots) stay tables.
4. Nothing essential needs sideways scrolling.

## Filters

On phone, search stays visible and the rest is in one sheet ([Filters-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Filters-m)). Changes wait, and the button says how many results there will be. Chips on the page show what is on.

## Forms

- One column, in the order people are asked. Long forms keep section tabs on top, which show the number of errors in each.
- The right keyboard: numbers for money and phone, email for email. Fields use 16px text, so phones don't zoom in.
- The total and the main button stay above the keyboard.

## Boards and calendars

- The production board shows one column at a time on phone, chosen with chips. Moving is done with the button or menu, never by dragging.
- Calendars become a list of days with the load bar. The date picker stays a month, with 44px days.

## Charts

Fewer dates and two by two cards, never smaller text. The day and hour chart becomes a list of the busiest times.

## Touch

- At least 44 by 44px with 8px between. Production check boxes have 48px rows.
- Nothing depends on hovering. What a tooltip says on desktop is written out.
- Swiping is never the only way.

## By page

| Page | Tablet | Phone |
|---|---|---|
| [Dashboard](./03-dashboard.md#dashboard) | Icon sidebar. Key figures in two columns, then one column in order of urgency | Range switch moves into กำหนดเอง. One column. Stages scroll sideways with the next one half visible. Recent orders become cards. Quick actions stack full width |
| [Orders list](./04-orders.md#orders-list) | Order date, type, items and fulfillment leave the table. Filters wrap to two rows | Each order is a card: number, customer, status, required date, fulfillment, total. Filters open as a bottom sheet whose button says แสดง 24 ออเดอร์. Selection starts with a long press or เลือก in the menu |
| [Order details](./04-orders.md#order-details) | One column: delivery and production move above payment | Header actions in one row, primary button fixed at the bottom beside โทร. Delivery summary comes first, then items, payment, activity. The progress shows the current step only |
| [Create order](./04-orders.md#create-order) | Summary moves under the form | One step per page. The total and ถัดไป stay at the bottom; tapping the total opens the summary |
| [Configure a custom cake](./04-orders.md#configure-a-custom-cake) | Panel takes 70% of the width | Full screen, total fixed at the bottom |
| [Configure a product set](./04-orders.md#configure-a-product-set) | Panel takes 70% of the width | Full screen |
| [Product list](./05-products.md#product-list) | Category and last updated leave the table | Photo cards with name, type, price and status |
| [Create or edit product](./05-products.md#create-or-edit-product) | Section menu becomes a row of tabs; preview goes last | One column in the same order. The section tabs scroll sideways and follow the page. Save stays at the bottom |
| [Product variants](./05-products.md#product-variants) | Table drops values and compare-at price | Each variant is a card that opens its own edit sheet |
| [Set list](./06-product-sets.md#set-list) | Two cards per row | One card per row, picture on the left |
| [Create or edit set](./06-product-sets.md#create-or-edit-set) | Side column moves below | One column. Order changes with buttons as well as dragging |
| [Set preview](./06-product-sets.md#set-preview) | Panel takes 70% of the width | Full screen |
| [Option groups](./07-custom-cake-configuration.md#option-groups) | List becomes a menu above the settings | List first, the chosen group below it. Choosing a group scrolls to its settings and moves focus there |
| [Cake templates](./07-custom-cake-configuration.md#cake-templates) | Templates become tabs | Questions as cards with up and down buttons |
| [Preview and price](./07-custom-cake-configuration.md#preview-and-price) | Price and kitchen summary move below the questions | One column: questions, then price, then the kitchen summary |
| [Stock overview](./08-inventory.md#stock-overview) | Minimum and cost leave the table | Cards with name, type, status and quantity. Receive is the widest button |
| [Item details](./08-inventory.md#item-details) | Panel takes 60% of the width | Full screen with actions at the bottom |
| [Movement history](./08-inventory.md#movement-history) | Same table, reference shortened | Cards with the change on the right |
| [Production overview](./09-production.md#production-overview) | Day plan scrolls sideways with names fixed | Day plan becomes a list by time. Figures in two columns |
| [Production board](./09-production.md#production-board) | Columns scroll sideways, three visible | One column at a time, chosen with chips. No dragging; the card's button and menu do the move |
| [Production calendar](./09-production.md#production-calendar) | Same month with shorter labels | Week list: one row per day with the bar, tap to see its jobs |
| [Job list](./09-production.md#job-list) | Category leaves the table | Cards |
| [Job details](./09-production.md#job-details) | Panel takes 70% of the width | Full screen. Check boxes are 48px tall for floury hands |
| [Today](./10-delivery-pickup.md#today) | Same two columns, names wrap | One column by time; delivery and pickup cards carry an icon and word |
| [Delivery calendar](./10-delivery-pickup.md#delivery-calendar) | Same grid, order names hidden | One card per day with its slots and numbers. Full slots are red and say 4/4 |
| [Delivery list](./10-delivery-pickup.md#delivery-list) | Driver leaves the table | Cards |
| [Delivery details](./10-delivery-pickup.md#delivery-details) | Side column moves below the address | Address, notes and items first, then the amount to collect. โทร and ส่งแล้ว stay at the bottom |
| [Pickup details](./10-delivery-pickup.md#pickup-details) | Same, one column | Primary button at the bottom |
| [Customer list](./11-customers.md#customer-list) | Email leaves the table | Cards with name, phone, orders and total |
| [Customer details](./11-customers.md#customer-details) | Side column moves below spending | Contact buttons and allergy first, then spending, orders, notes, dates and addresses |
| [Discount list](./12-discounts-promotions.md#discount-list) | Two cards per row | One card per row |
| [Create or edit discount](./12-discounts-promotions.md#create-or-edit-discount) | Side column moves below | One column; the sentence and price example come last, just above บันทึก |
| [Discount details](./12-discounts-promotions.md#discount-details) | One column | One column, orders as cards |
| [Payment overview](./13-payment-management.md#payment-overview) | Figures two by two | One column: received, outstanding, slips to check, then what to collect |
| [Payment history](./13-payment-management.md#payment-history) | Method shown as an icon with a label on focus | Cards with the amount on the right |
| [Payment details](./13-payment-management.md#payment-details) | One column | บันทึกรับเงิน in the header, both statuses, then received and remaining |
| [Staff list](./14-staff-permissions.md#staff-list) | Last active leaves the table | Cards |
| [Staff details](./14-staff-permissions.md#staff-details) | One column | One column |
| [Roles and permissions](./14-staff-permissions.md#roles-and-permissions) | Two roles at a time | One role at a time, each area as a card |
| [Sales report](./15-reports-analytics.md#sales-report) | Breakdown stacks | Cards two by two; chart shows fewer dates |
| [Order report](./15-reports-analytics.md#order-report) | Charts stack | Day and hour chart becomes the five busiest times |
| [Product performance](./15-reports-analytics.md#product-performance) | Share leaves the table | Cards |
| [Customer report](./15-reports-analytics.md#customer-report) | Stacks | Cards two by two |
| [Inventory report](./15-reports-analytics.md#inventory-report) | Stacks | Table becomes cards |
| [Production report](./15-reports-analytics.md#production-report) | Stacks | Chart shows 7 days |
| [Payment report](./15-reports-analytics.md#payment-report) | Stacks | Table becomes cards |
| [Notification center](./16-notifications.md#notification-center) | Details move under the selected item | Categories are chips. Details are a page of their own |
| [Notification preferences](./16-notifications.md#notification-preferences) | Same table | One card per category |


Settings pages share one rule: the section menu becomes tabs that scroll sideways, with the current one in view.

## Check at

320, 390, 768, 820, 1024, 1280 and 1440px; with text at 200%; and with Thai names twice as long as the samples.
