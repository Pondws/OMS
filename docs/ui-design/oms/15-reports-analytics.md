# Reports and analytics

Seven reports with one frame: same range, same comparison, same export. Each answers its own questions, so the middle differs.

| Page | Screens | Address |
|---|---|---|
| [Sales report](#sales-report) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportSales) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportSales-m) | /reports/sales |
| [Order report](#order-report) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportOrders) | /reports/orders |
| [Product performance](#product-performance) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportProducts) | /reports/products |
| [Customer report](#customer-report) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportCustomers) | /reports/customers |
| [Inventory report](#inventory-report) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportInventory) | /reports/inventory |
| [Production report](#production-report) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportProduction) | /reports/production |
| [Payment report](#payment-report) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportPayments) | /reports/payments |

## The shared frame

- **Range:** one date range for all seven reports. It stays when changing tab.
- **Comparison:** the same number of days before, on by default. Differences are written as words and numbers, never only as color.
- **Filters:** each report has its own, after the range.
- **Export:** CSV of the table behind the report, or a print view.
- **Charts:** every chart has a title that says what it shows, its unit, and a table view with the same numbers.
- **States:** skeleton for each card. A range without data says “ไม่มีข้อมูลในช่วงนี้” and offers a longer range. A card that fails offers ลองอีกครั้ง while the others stay.

## Sales report

How much was sold, of what, and through which channel.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportSales) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportSales-m)
- **Address:** /reports/sales
- **Who:** Admin, Manager
- **Controls:** [Reports](./20-interaction-specifications.md#reports)

### Layout

| Region | Content |
|---|---|
| Cards | Sales, orders, average order, discounts |
| Chart | Sales every two days against the previous period, as chart or table |
| Breakdown | By product type and by channel |

### Tablet and phone

- **768 to 1023px:** Breakdown stacks.
- **Below 768px:** Cards two by two; chart shows fewer dates.

## Order report

How orders arrive and where they stop.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportOrders)
- **Address:** /reports/orders
- **Who:** Admin, Manager
- **Controls:** [Reports](./20-interaction-specifications.md#reports)

### Layout

| Region | Content |
|---|---|
| Cards | Orders, cancelled, time to confirm, days ordered ahead |
| Charts | How far orders got, and when customers order by day and hour |
| Table | Cancellation reasons with value |

### Tablet and phone

- **768 to 1023px:** Charts stack.
- **Below 768px:** Day and hour chart becomes the five busiest times.

## Product performance

What to promote, change or drop.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportProducts)
- **Address:** /reports/products
- **Who:** Admin, Manager
- **Controls:** [Reports](./20-interaction-specifications.md#reports)

### Layout

| Region | Content |
|---|---|
| Cards | Best seller, fastest growing, average margin, not selling |
| Table | Rank, product, sold, sales, share, margin, change |
| Breakdown | Most chosen cake options and add-ons |

### Tablet and phone

- **768 to 1023px:** Share leaves the table.
- **Below 768px:** Cards.

## Customer report

Whether people come back.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportCustomers)
- **Address:** /reports/customers
- **Who:** Admin, Manager
- **Controls:** [Reports](./20-interaction-specifications.md#reports)

### Layout

| Region | Content |
|---|---|
| Cards | Customers who ordered, new, returning, spending each |
| Chart | New and returning by month |
| Lists | Top customers, and people who have not ordered in 90 days |

### Tablet and phone

- **768 to 1023px:** Stacks.
- **Below 768px:** Cards two by two.

## Inventory report

What stock costs and what is wasted.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportInventory)
- **Address:** /reports/inventory
- **Who:** Admin, Manager
- **Controls:** [Reports](./20-interaction-specifications.md#reports)

### Layout

| Region | Content |
|---|---|
| Cards | Stock value, used, wasted, times out of stock |
| Charts | Most used by value, waste by reason |
| Table | What to order, how much and by when |

### Tablet and phone

- **768 to 1023px:** Stacks.
- **Below 768px:** Table becomes cards.

## Production report

Whether the kitchen keeps up.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportProduction)
- **Address:** /reports/production
- **Who:** Admin, Manager
- **Controls:** [Reports](./20-interaction-specifications.md#reports)

### Layout

| Region | Content |
|---|---|
| Cards | Jobs done, on time, passed at first check, average time |
| Charts | Jobs per day against capacity, reasons for being late |
| Table | Results by person |

### Rules

- Results by person are for planning shifts. Only admins and managers see them.

### Tablet and phone

- **768 to 1023px:** Stacks.
- **Below 768px:** Chart shows 7 days.

## Payment report

What came in and what is overdue.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportPayments)
- **Address:** /reports/payments
- **Who:** Admin, Manager
- **Controls:** [Reports](./20-interaction-specifications.md#reports)

### Layout

| Region | Content |
|---|---|
| Cards | Received, outstanding, refunded, deposits held |
| Charts | By method, and how old the balances are |
| Table | Daily totals for the bookkeeper |

### Tablet and phone

- **768 to 1023px:** Stacks.
- **Below 768px:** Table becomes cards.
