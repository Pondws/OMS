# Dashboard

The first page after sign in. It answers two questions in order: what needs someone now, and is today on track.

## Dashboard

See what is late, waiting or running out, and go straight to it.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main-m)
- **Address:** /dashboard
- **Who:** Everyone except kitchen roles, who start on the production board
- **Controls:** [Dashboard](./20-interaction-specifications.md#dashboard)

### Layout

| Region | Content |
|---|---|
| Header | Greeting, date, range switch (วันนี้, 7 วัน, 30 วัน), custom range, สร้างออเดอร์ |
| Needs attention (ต้องจัดการ) | Late jobs, orders waiting for confirmation, slips to check, low stock. One line each, with the oldest or most urgent detail. An item at zero disappears; with none left the strip is hidden |
| Key figures | Total sales, new orders, outstanding payments, deliveries and pickups today, each compared with the previous period |
| Work by stage (งานตามขั้นตอน) | Pending, confirmed, in production, quality check and ready counts, in workflow order |
| Two columns | Left: today's deliveries and pickups, order trend, quick actions. Right: sales overview, recent orders, production overview |

### Data shown

| Data | Example | Note |
|---|---|---|
| Total sales | ฿12,480, 8% above yesterday | Follows the range |
| Total orders | 14 new, 12 yesterday | Follows the range |
| Pending, confirmed, in production, ready | 6, 9, 8, 4, plus 2 in quality check | Always now, whatever the range |
| Upcoming deliveries | 11 today, 4 ready | Always today |
| Outstanding payments | ฿18,665 from 9 orders | Always now |
| Low stock | 5 items, 1 empty | Always now |

### Rules

- The range switch changes sales, new orders and the two charts. Work in progress always shows now, because a range would hide work that still has to be done.
- Money cards and the sales chart are left out for roles that can't see payments. The remaining cards fill the row.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** First day: charts are replaced by three steps (add a product, set delivery times, create the first order)
- **Error:** Each card fails alone and offers ลองอีกครั้ง. The rest of the page stays usable

### Tablet and phone

- **768 to 1023px:** Icon sidebar. Key figures in two columns, then one column in order of urgency.
- **Below 768px:** Range switch moves into กำหนดเอง. One column. Stages scroll sideways with the next one half visible. Recent orders become cards. Quick actions stack full width.
