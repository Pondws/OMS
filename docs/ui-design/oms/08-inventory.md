# Inventory

Ingredients, packaging and supplies. The page leads with what must be ordered, because that is what stops production.

| Page | Screens | Address |
|---|---|---|
| [Stock overview](#stock-overview) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory-m) | /inventory |
| [Item details](#item-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDetail-m) | Panel over the list, /inventory/whip-cream |
| [Movement history](#movement-history) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Movements) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Movements-m) | /inventory/movements |

## Stock overview

Know what is running out, and record what comes in and goes out.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory-m)
- **Address:** /inventory
- **Who:** Admin, Manager, kitchen. Staff can view
- **Controls:** [Inventory](./20-interaction-specifications.md#inventory)

### Layout

| Region | Content |
|---|---|
| Header | Last count, ประวัติ, ปรับสต็อก, เบิกออก, รับเข้า |
| Order soon | Items that will run out, with the day they last until, based on the last 7 days' use |
| Type tabs | ทั้งหมด 64, วัตถุดิบ 38, บรรจุภัณฑ์ 15, อุปกรณ์ 11 |
| Filters | Search, status, supplier, sort. Total stock value on the right |
| Table | Lowest first |

### Data shown

| Data | Example | Note |
|---|---|---|
| Quantity and unit | 4 ลิตร | Unit always beside the number |
| Level | Bar against the reorder level | The status word says the same |
| Minimum stock | 3 | Below this production is at risk |
| Reorder level | 6 | At or below this the item is ใกล้หมด |
| Cost per unit and stock value | ฿165, ฿660 | Hidden for roles that can't see cost |
| Stock status | เพียงพอ, ใกล้หมด, หมด | From quantity and reorder level; never set by hand |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “ยังไม่มีรายการ” with เพิ่มรายการแรก and import

### Tablet and phone

- **768 to 1023px:** Minimum and cost leave the table.
- **Below 768px:** Cards with name, type, status and quantity. Receive is the widest button.

## Item details

See one item's level, use, cost and history.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDetail-m)
- **Address:** Panel over the list, /inventory/whip-cream
- **Who:** Same as the list
- **Controls:** [Inventory](./20-interaction-specifications.md#inventory)

### Layout

| Region | Content |
|---|---|
| Panel | Quantity, status, days left, 7 day chart, cost, value, supplier, earliest expiry, latest movements, three stock actions |

### Tablet and phone

- **768 to 1023px:** Panel takes 60% of the width.
- **Below 768px:** Full screen with actions at the bottom.

## Movement history

Trace every change.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Movements) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Movements-m)
- **Address:** /inventory/movements
- **Who:** Same as the list
- **Controls:** [Inventory](./20-interaction-specifications.md#inventory)

### Layout

| Region | Content |
|---|---|
| Filters | Item or job number, type, staff, date range |
| Table | Time, item, type, change, quantity after, reference, person |

### Rules

- Movement types: รับเข้า, เบิกออก, ปรับยอด, ของเสีย. A movement can't be edited or deleted; a mistake is corrected with a new one.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “ไม่มีการเคลื่อนไหวในช่วงนี้”

### Tablet and phone

- **768 to 1023px:** Same table, reference shortened.
- **Below 768px:** Cards with the change on the right.

## Dialogs

Screens: [InventoryDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDialogs). Controls: [Inventory](./20-interaction-specifications.md#inventory).

- Stock in: quantity, cost, expiry, delivery note.
- Stock out: quantity, reason, job.
- Adjustment: the counted number, never the difference.
- Large difference (over 50%): shows the value lost and asks for a second count.
- Each one shows before and after.
