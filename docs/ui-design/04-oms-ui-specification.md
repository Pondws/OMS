# OMS interface specification

> **For the OMS, use [the oms folder](./oms/00-overview.md).** It replaces this file. Statuses, roles and pages changed there.

**Status:** proposed, Stage 4. Screens are not implemented.

The OMS is for staff who use it all day. It favors density, speed and a steady layout over decoration.

## Shell

```text
Desktop
┌────────────────────┬──────────────────────────────────────────────────────────┐
│ Sidebar            │ [menu] [Search orders......]   [alerts] [+ Create order] │
│ 256px open         │ ----------- top bar, 56px ------------------             │
│ 48px as icons      │ Breadcrumb                                               │
│                    │ Page title  [status]                   [other] [primary] │
│ Overview           │                                                          │
│ Sales              │ Content, 24px gutter, at most 1600px wide                │
│ Catalog            │                                                          │
│ Operations         │                                                          │
│ Business           │                                                          │
│ Settings           │                                                          │
│                    │                                                          │
│ [avatar] Account   │                                                          │
└────────────────────┴──────────────────────────────────────────────────────────┘
```

```text
Tablet                                              Phone
┌────────┬──────────────────────────────────────┐   ┌────────────────────────────┐
│ [i]    │ [menu] [Search....]       [+ Create] │   │ [menu] OMS    [search] [+] │
│ [i]    │ Page title                 [primary] │   ├────────────────────────────┤
│ [i]    │                                      │   │ < Back                     │
│ [i]    │ Content, 24px gutter                 │   │ Page title           [...] │
│ 48px   │                                      │   │                            │
└────────┴──────────────────────────────────────┘   │ Content, 16px gutter       │
                                                    ├────────────────────────────┤
                                                    │ [ Primary action ]         │
                                                    └────────────────────────────┘
```

The bracketed names are controls. Icons are lucide, 16px.

## Navigation

| Group | Items | Route |
|---|---|---|
| ภาพรวม | แดชบอร์ด | `/dashboard` |
| การขาย | ออเดอร์, ลูกค้า, ส่วนลดและโปรโมชัน | `/order`, `/customer`, `/discount` |
| สินค้า | สินค้า, เซ็ตสินค้า, กลุ่มตัวเลือก, หมวดหมู่, แท็ก | `/product`, `/product-set`, `/product-variant`, `/product-category`, `/product-tag` |
| ปฏิบัติการ | คลังสินค้า, การผลิต, จัดส่งและรับสินค้า | `/inventory`, `/production`, `/delivery` |
| ธุรกิจ | พนักงาน, รายงาน | `/staff`, `/report/sales` |
| ตั้งค่า | ตั้งค่าร้าน | `/setting` |

- Groups are always open headings, not folding menus. With 15 items, folding hides more than it saves. This also removes the arrow that doesn't turn today.
- Pages inside an area, such as board, calendar and tasks in Production, are tabs under the page title.
- Orders and Inventory show a count when something needs attention. The count has a text label for screen readers.
- The current item uses `sidebar-accent`, medium weight text, and is announced as the current page.

## Layout patterns

Every page uses one of five layouts. Page entries list only what differs.

### List

The whole row opens the record. Numbers align right. Row actions sit in one menu, with at most one visible button. Selecting rows replaces the filter row with bulk actions.

### Detail

The record and its next action at the top. Work to do in the main 8 columns, facts about it in the side 4.

### Form

Titled cards in the main column, with status and summary at the side. Labels sit above fields. Optional fields say "(ไม่บังคับ)", since most fields are required. Save and Cancel sit top right on desktop and in `StickyActionBar` on phones. Fields are checked when the person leaves them, then while they correct them.

### Board

Date control at the top, then columns by stage, slot or day. Each column shows its count.

### Report

One question as the title, figures that answer it, then charts, then the table behind them.

## Wireframes

One set per layout, for desktop (1280px), tablet (768px) and phone (390px). Each page entry names the one it follows.

How to read them: `[ ]` is a button or field, `( )` is a chip or choice, `[#]` is a category swatch, `[p]` a photo, `[t]` a thumbnail, `>` at an edge means it scrolls sideways.

### Wireframe: Dashboard

```text
Desktop, 12 columns
┌────────────────────────────────────────────────────────────────────────┐
│ Needs attention:  2 jobs late  |  3 slips to review  |  5 items low    │
├─────────────────┬─────────────────┬─────────────────┬──────────────────┤
│ Sales today     │ New orders      │ Due today       │ In production    │
├─────────────────┴─────────────────┼─────────────────┴──────────────────┤
│ Deliveries and pickups today      │ Sales            [Last 7 days v]   │
│ 10:00  #1042  Delivery  [status]  │                                    │
│ 11:30  #1039  Pickup    [status]  │       line chart, 280px tall       │
│ See all                           │                                    │
├───────────────────────────────────┼────────────────────────────────────┤
│ Orders by status                  │ Production by stage                │
└───────────────────────────────────┴────────────────────────────────────┘
```

```text
Tablet                                            Phone
┌─────────────────────────────────────────────┐   ┌───────────────────────────┐
│ Needs attention                             │   │ Needs attention           │
├──────────────────────┬──────────────────────┤   │ 2 late >                  │
│ Sales                │ New orders           │   │ 3 slips >                 │
├──────────────────────┼──────────────────────┤   │ 5 low >                   │
│ Due today            │ In production        │   ├─────────────┬─────────────┤
├──────────────────────┼──────────────────────┤   │ Due today   │ In prod.    │
│ Deliveries today     │ Production           │   ├─────────────┴─────────────┤
├──────────────────────┴──────────────────────┤   │ Deliveries today          │
│ Sales chart                                 │   ├─────────────┬─────────────┤
└─────────────────────────────────────────────┘   │ Sales       │ Orders      │
                                                  ├─────────────┴─────────────┤
                                                  │ Sales chart, 220px        │
                                                  └───────────────────────────┘
```

### Wireframe: List

```text
Desktop
┌────────────────────────────────────────────────────────────────────────────────┐
│ Orders                                                        [+ Create order] │
│ [Today] [To pay] [Slips] [In production] [All]                                 │
├────────────────────────────────────────────────────────────────────────────────┤
│ [Search............] [Status v] [Category v] [Date v]                          │
│ (Status: Paid x) (Custom x)  Clear all                              128 orders │
├─────────────┬──────────────────────┬───────────────┬─────────────┬─────────────┤
│ Due         │ Order, customer      │ Status        │ Payment     │ Total       │
├─────────────┼──────────────────────┼───────────────┼─────────────┼─────────────┤
│ 20 Dec 10am │ #1042  Name          │ [badge]       │ [badge]     │ 1,290 [...] │
├─────────────┴──────────────────────┴───────────────┴─────────────┴─────────────┤
│ Showing 1-20 of 128                                     Rows [20 v]  < 1 2 3 > │
└────────────────────────────────────────────────────────────────────────────────┘
```

```text
Tablet                                             Phone, cards
┌──────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Orders                            [+ Create] │   │ Orders                 [+] │
│ [Today] [To pay] [Slips] >                   │   │ [Today] [To pay] >         │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ [Search........] [Filter (2)] [Date]         │   │ [Search.......] [Filter 2] │
├───────────┬───────────────┬──────────────────┤   ├────────────────────────────┤
│ Due       │ Order         │ Status           │   │ #1042              [badge] │
├───────────┼───────────────┼──────────────────┤   │ Name                       │
│ 10:00     │ #1042 Name    │ [badge] [badge]  │   │ Today 10:00          1,290 │
├───────────┴───────────────┴──────────────────┤   ├────────────────────────────┤
│ Payment and status share one column          │   │ #1039              [badge] │
└──────────────────────────────────────────────┘   │ Name                       │
                                                   │ Today 11:30            690 │
                                                   ├────────────────────────────┤
                                                   │ [ Load more ]              │
                                                   └────────────────────────────┘
```

### Wireframe: Detail

```text
Desktop
┌───────────────────────────────────────────────────────────────────────────┐
│ < Orders                                                                  │
│ #1042 [In production] [Paid]                   [Print] [...] [Mark ready] │
├───────────────────────────────────────────────┬───────────────────────────┤
│ Items, 8 columns                              │ When and where, 4 columns │
│ [photo] Custom cake x1                  1,290 │ 20 Dec, 10:00-11:00       │
│         Size, flavor, cream, color            │ Delivery, address         │
│         Message in large type                 │                           │
│         [reference] [reference]               │                           │
├───────────────────────────────────────────────┼───────────────────────────┤
│ Payment                                       │ Customer                  │
│ Subtotal, delivery, discount, total           │ Name, phone [copy]        │
│ Each payment, with slip                       │ Note: allergies           │
├───────────────────────────────────────────────┴───────────────────────────┤
│ History: who did what, and when                                           │
└───────────────────────────────────────────────────────────────────────────┘
```

```text
Tablet                                             Phone
┌──────────────────────────────────────────────┐   ┌────────────────────────────┐
│ #1042 [status] [paid]                  [...] │   │ < Orders             [...] │
├──────────────────────┬───────────────────────┤   │ #1042                      │
│ When and where       │ Customer              │   │ [In production] [Paid]     │
├──────────────────────┴───────────────────────┤   ├────────────────────────────┤
│ Items                                        │   │ 20 Dec, 10:00              │
├──────────────────────┬───────────────────────┤   │ Delivery, address          │
│ Payment              │ History               │   ├────────────────────────────┤
├──────────────────────┴───────────────────────┤   │ Items, choices, message    │
│ [ Mark ready ]                               │   ├────────────────────────────┤
└──────────────────────────────────────────────┘   │ Payment                    │
                                                   ├────────────────────────────┤
                                                   │ Customer  [call] [copy]    │
                                                   ├────────────────────────────┤
                                                   │ History                    │
                                                   ├────────────────────────────┤
                                                   │ [ Mark ready ]  sticky     │
                                                   └────────────────────────────┘
```

### Wireframe: Form

```text
Desktop
┌──────────────────────────────────────────────────────────────────────────┐
│ < Products                                                               │
│ Create product                                           [Cancel] [Save] │
├───────────────────────────────────────────────┬──────────────────────────┤
│ 1 Category type and name                      │ Status                   │
│ ( ) Fixed ( ) Custom ( ) Set ( ) Bakery       │ [On sale v]              │
│ Name (required)                               │                          │
│ Short description (optional)                  │ Lead time                │
│                                               │ Allergens                │
│                                               │ Tags                     │
├───────────────────────────────────────────────┼──────────────────────────┤
│ 2 Photos                                      │ Preview                  │
│ [cover] [photo] [photo] [+ add]               │ Options as the           │
│                                               │ customer sees them       │
├───────────────────────────────────────────────┴──────────────────────────┤
│ 3 Options   [+ add group]   [drag] [up] [down]                           │
├──────────────────────────────────────────────────────────────────────────┤
│ 4 Variants: name | price | before discount | stock | on sale             │
├──────────────────────────────────────────────────────────────────────────┤
│ 5 Add-ons                                                                │
└──────────────────────────────────────────────────────────────────────────┘
```

```text
Tablet                                             Phone, sections fold
┌──────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Create product               [Cancel] [Save] │   │ < Create product           │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ Category type                                │   │ Category type, 2 by 2      │
├──────────────────────┬───────────────────────┤   ├────────────────────────────┤
│ Name                 │ Status                │   │ Name                       │
├──────────────────────┴───────────────────────┤   ├────────────────────────────┤
│ Photos, 4 across                             │   │ Photos, 3 across           │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ Options                                      │   │ Options            [v]     │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ Variants table                               │   │ Variants           [v]     │
└──────────────────────────────────────────────┘   ├────────────────────────────┤
                                                   │ [Cancel]  [Save]  sticky   │
                                                   └────────────────────────────┘
```

### Wireframe: List with side sheet (Inventory)

```text
Desktop and tablet                                                             Phone, full height
┌──────────────────────────────────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Inventory  [Products] [Ingredients]                                      │   │ Item name              [x] │
├────────────────────────┬────────────────────────┬────────────────────────┤   ├────────────────────────────┤
│ Low 5                  │ Out 2                  │ All 86                 │   │ 24 left, reorder at 5      │
├────────────────────────┴──────────────┬─────────┴────────────────────────┤   ├────────────────────────────┤
│ Item | variant | left | status        │ [photo] Item name            [x] │   │ Receive | Damaged | Count  │
│                                       │ 24 left, reorder at 5            │   ├────────────────────────────┤
│ selected row is tinted                │ (.)Receive ( )Damaged ( )Count   │   │ Amount  [-]  1  [+]        │
│                                       │ Amount [- 1 +]   Note            │   │ Note                       │
│ The table stays usable                │ Result: 24 to 25                 │   │ Result: 24 to 25           │
│                                       │ History                          │   ├────────────────────────────┤
│                                       │ [ Save ]                         │   │ History                    │
└───────────────────────────────────────┴──────────────────────────────────┘   ├────────────────────────────┤
                                                                               │ [ Save ]  sticky           │
                                                                               └────────────────────────────┘
```

### Wireframe: Board

```text
Desktop, five equal columns
┌───────────────────────────────────────────────────────────────────────────────┐
│ Production [Board] [Calendar] [My tasks]                < 20 Dec >  [Staff v] │
├───────────────┬───────────────┬───────────────┬───────────────┬───────────────┤
│ Queue 4       │ Baking 2      │ Decorating 3  │ Check 1       │ Done 6        │
├───────────────┼───────────────┼───────────────┼───────────────┼───────────────┤
│ 13:00 LATE    │ 14:00         │ 15:30         │               │               │
│ [#] Custom    │ [#] Fixed     │ [#] Set       │               │               │
│ 2 lb, choco   │ 1 lb          │ (A)   [...]   │               │               │
│ "message"     │ (C)   [...]   │               │               │               │
│ (A)(B) [...]  │               │               │               │               │
└───────────────┴───────────────┴───────────────┴───────────────┴───────────────┘
```

```text
Tablet, columns at least 260px                     Phone, one stage at a time
┌──────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Production                        < 20 Dec > │   │ Production      < 20 Dec > │
├───────────────┬───────────────┬──────────────┤   ├────────────────────────────┤
│ Queue 4       │ Baking 2      │ Decora       │   │ [Queue 4] [Baking 2] >     │
├───────────────┼───────────────┼──────────────┤   ├────────────────────────────┤
│ Card, large   │ Card          │ columns      │   │ 13:00 LATE           [...] │
│ text          │               │ scroll       │   │ [#] Custom, 2 lb           │
│ [Next stage]  │ [Next stage]  │              │   │ "message"                  │
└───────────────┴───────────────┴──────────────┘   │ [ Move to Baking ]         │
                                                   ├────────────────────────────┤
                                                   │ 14:00                [...] │
                                                   │ [#] Fixed, 1 lb            │
                                                   └────────────────────────────┘
```

### Wireframe: Delivery schedule

```text
Desktop; tablet is the same with 16px gaps                                 Phone, one list by time
┌──────────────────────────────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Delivery and pickup  [All] [Delivery] [Pickup]            < 20 Dec > │   │ 10:00-11:00                │
├──────────────────────────────────┬───────────────────────────────────┤   ├────────────────────────────┤
│ Delivery 6                       │ Pickup 4                          │   │ #1042 Delivery     [badge] │
├──────────────────────────────────┼───────────────────────────────────┤   │ Name, address              │
│ 10:00-11:00                      │ 10:00-11:00                       │   │ [Call]  [Copy address]     │
│ #1042 Name, area  [driver v]     │ #1039 Name                        │   │ [ Mark delivered ]         │
│ [In production] not ready yet    │ [Ready] [ Hand over ]             │   ├────────────────────────────┤
├──────────────────────────────────┼───────────────────────────────────┤   │ #1039 Pickup       [badge] │
│ 11:00-12:00                      │ 11:00-12:00                       │   │ [ Hand over ]              │
└──────────────────────────────────┴───────────────────────────────────┘   └────────────────────────────┘
```

### Wireframe: Report

```text
Desktop; tablet keeps 2 columns                                                Phone
┌──────────────────────────────────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Sales report                       [Compare] [Last 30 days v] [Download] │   │ Sales report               │
├────────────────────────┬────────────────────────┬────────────────────────┤   │ [Last 30 days v]     [...] │
│ Total, change          │ Orders                 │ Average                │   ├─────────────┬──────────────┤
├────────────────────────┴────────────────────────┴────────────────────────┤   │ Total       │ Orders       │
│ Sales over time, 320px                [Chart | Table]                    │   ├─────────────┴──────────────┤
├────────────────────────────────────┬─────────────────────────────────────┤   │ Chart, 220px               │
│ By category, bars                  │ Top products, bars                  │   ├────────────────────────────┤
├────────────────────────────────────┴─────────────────────────────────────┤   │ By category                │
│ Table                                                                    │   ├────────────────────────────┤
└──────────────────────────────────────────────────────────────────────────┘   │ Top products               │
                                                                               ├────────────────────────────┤
                                                                               │ Table as cards             │
                                                                               └────────────────────────────┘
```

### Wireframe: Production calendar

```text
Desktop and tablet                                                          Phone, one week as a list
┌───────────────────────────────────────────────────────────────────────┐   ┌─────────────────────────────────┐
│ Production [Board] [Calendar] [My tasks]   < December 2026 >          │   │ Production                      │
├─────────┬─────────┬─────────┬─────────┬─────────┬─────────┬───────────┤   │ < 14-20 December >              │
│ Mon     │ Tue     │ Wed     │ Thu     │ Fri     │ Sat     │ Sun       │   ├─────────────────────────────────┤
├─────────┼─────────┼─────────┼─────────┼─────────┼─────────┼───────────┤   │ Mon 14                6 / 12  > │
│ 14      │ 15      │ 16      │ 17      │ 18      │ 19      │ 20        │   ├─────────────────────────────────┤
│ 6 / 12  │ 8 / 12  │ 9 / 12  │ 11 / 12 │ 12 / 12 │ 12 / 12 │ Closed    │   │ Thu 17  Almost full  11 / 12  > │
│         │         │         │ Almost  │ Full    │ Full    │           │   ├─────────────────────────────────┤
├─────────┴─────────┴─────────┴─────────┴─────────┴─────────┴───────────┤   │ Fri 18  Full         12 / 12  > │
│ Choosing a day opens its jobs in a side sheet                         │   ├─────────────────────────────────┤
└───────────────────────────────────────────────────────────────────────┘   │ Sun 20  Closed                > │
                                                                            └─────────────────────────────────┘
```

### Wireframe: Sign in

```text
Desktop and tablet                                                Phone, no photo
┌──────────────────────────────┬──────────────────────────────┐   ┌────────────────────────────┐
│ Photo, half the width        │ Sign in                      │   │ Logo                       │
│                              │ Email                        │   │ Sign in                    │
│                              │ Password        [show]       │   │ Email                      │
│                              │ Forgot password?             │   │ Password        [show]     │
│                              │ [ Sign in ]                  │   │ Forgot password?           │
└──────────────────────────────┴──────────────────────────────┘   │ [ Sign in ]                │
                                                                  └────────────────────────────┘
```

## Order workflow

```mermaid
stateDiagram-v2
  direction LR
  state "รอชำระเงิน" as P
  state "ยืนยันแล้ว" as C
  state "กำลังผลิต" as M
  state "พร้อมส่งหรือรับ" as R
  state "กำลังจัดส่ง" as O
  state "สำเร็จ" as D
  state "ยกเลิก" as X
  P --> C
  C --> M
  M --> R
  R --> O: delivery
  R --> D: pickup
  O --> D
  P --> X
  C --> X
  M --> X: manager
  O --> R: not delivered
```

This shows which button the page offers next. Each step is defined in [12-interaction-specifications.md](./12-interaction-specifications.md#status-changes). It doesn't define server rules.

## Rules for actions

| Action | Pattern |
|---|---|
| Easy to undo (move a job, switch a product off) | Do it at once, with "เลิกทำ" for 5 seconds |
| Hard to undo (cancel, delete) | `ConfirmDialog` that names the record |
| Involves money (refund) | `ConfirmDialog` with the amount and a required reason |
| Saved | Toast at the bottom, and the page shows the new state |

## Pages

### Overview

#### Dashboard

`/dashboard` · Placeholder exists

- **Purpose:** See what needs attention today, then how sales are going.
- **Layout:** Report
- **Wireframe:** [Dashboard](#wireframe-dashboard)
- **Order of information:** 1 Needs attention (late jobs, slips to review, low stock). 2 Key figures. 3 Today's deliveries and pickups. 4 Sales chart. 5 Orders and production by status
- **Components:** `PageHeader`, `StatCard`, `ChartCard`, `DeliveryCard`, `StatusBadge`, `DateRangePicker`
- **Interactions:** Every figure opens the list behind it, already filtered. The date range changes sales only, never "today"
- **Empty:** New shop: setup checklist in place of the chart. Nothing urgent: "วันนี้ไม่มีเรื่องเร่งด่วน"
- **Loading:** Each card has its own skeleton
- **Error:** One card fails alone with retry; the rest still work
- **Responsive:** Phone: attention and today come first, chart last. Tablet: 2 columns

### Sales

#### Order list

`/order` · New

- **Purpose:** Find any order and see what state it is in.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Due date and time. 2 Order number and customer. 3 Status and payment. 4 Total
- **Components:** `PageHeader`, `OrderTable`, `DataTable`, `SearchInput`, `FilterBar`, `FilterChip`, `DateRangePicker`, `StatusBadge`, `CategoryLabel`, `OrderCard`, `ErrorState`
- **Interactions:** Saved views as tabs: today, waiting for payment, slips to review, in production, all. Search by number, name or phone. Sort by due date (default), created, total. Filters live in the URL
- **Empty:** First use: "ยังไม่มีออเดอร์" with "สร้างออเดอร์". No match: clear filters
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: `OrderCard` list, filters in a sheet, tabs scroll sideways

#### Order details

`/order/[id]` · New

- **Purpose:** Handle one order from start to finish on one page.
- **Layout:** Detail
- **Wireframe:** [Detail](#wireframe-detail)
- **Order of information:** 1 Status and next action. 2 Due date, method and place. 3 Items with every customization. 4 Payment. 5 Customer. 6 History
- **Components:** `PageHeader`, `StatusBadge`, `OrderItemCard`, `CustomizationSummary`, `PriceSummary`, `PaymentHistory`, `CustomerInfoCard`, `Timeline`, `ImageGallery`, `ConfirmDialog`, `CategoryLabel`, `StickyActionBar`
- **Interactions:** One primary button for the next step, such as "เริ่มผลิต". Review a slip beside the amount due. Change date, cancel or refund from the menu, always with a reason. Print the kitchen card
- **Empty:** No payment yet: show the amount due and how to pay
- **Loading:** Skeleton in the final layout
- **Error:** Not found: link back to orders. Failed action: status goes back and a message explains
- **Responsive:** Phone: one column in the order above, next action in `StickyActionBar`

#### Create order

`/order/create` · New (gap in the brief)

- **Purpose:** Enter an order from phone, LINE or the counter in one pass.
- **Layout:** Form
- **Wireframe:** [Form](#wireframe-form)
- **Order of information:** 1 Customer. 2 Items. 3 Date and method. 4 Payment. Summary at the side
- **Components:** `PageHeader`, `CardBody`, `Autocomplete`, `ProductOptionGroup`, `ProductAddonSelector`, `CakeMessageInput`, `ImageUpload`, `QuantityStepper`, `FulfillmentPicker`, `OrderSummary`, `FormField`, `StickyActionBar`
- **Interactions:** Find a customer by phone number or add one in place. Pick a product, answer its options in a side sheet, add it. Staff may override a full day with a reason
- **Empty:** No items yet: product search is focused
- **Loading:** Product options load inside the sheet
- **Error:** Server errors show at the top of the form and beside the field; typed data is never lost
- **Responsive:** Phone: sections stack, summary collapses into the bottom bar

#### Customer list

`/customer` · New

- **Purpose:** Find a customer and see how often they buy.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Name and phone. 2 Last order. 3 Order count and total spent
- **Components:** `PageHeader`, `DataTable`, `SearchInput`, `FilterBar`, `FilterChip`, `ErrorState`
- **Interactions:** Search by name, phone or email. A row opens the profile
- **Empty:** "ลูกค้าจะแสดงที่นี่หลังมีออเดอร์แรก"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards with name, phone and last order

#### Customer profile

`/customer/[id]` · New

- **Purpose:** Understand one customer and reorder for them.
- **Layout:** Detail
- **Wireframe:** [Detail](#wireframe-detail)
- **Order of information:** 1 Contact and notes such as allergies. 2 Order history. 3 Addresses
- **Components:** `PageHeader`, `CustomerInfoCard`, `OrderTable`, `CardBody`, `StatCard`, `OrderCard`
- **Interactions:** Edit contact and notes. Create an order with the customer filled in
- **Empty:** No orders: "ยังไม่มีออเดอร์"
- **Loading:** Skeleton for contact, then the table
- **Error:** Not found: link back to customers
- **Responsive:** Phone: contact first, orders as `OrderCard`

#### Discount list

`/discount` · New

- **Purpose:** See which discounts are running, planned or over.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Name and code. 2 Status and dates. 3 Amount. 4 Times used
- **Components:** `PageHeader`, `DataTable`, `StatusBadge`, `FilterBar`, `SearchInput`, `ConfirmDialog`, `ErrorState`
- **Interactions:** Tabs: running, planned, ended. Pause or copy from the row menu
- **Empty:** "ยังไม่มีส่วนลด" with "สร้างส่วนลด"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards

#### Create or edit discount

`/discount/create, /discount/edit/[id]` · New

- **Purpose:** Set up a discount without surprises.
- **Layout:** Form
- **Wireframe:** [Form](#wireframe-form)
- **Order of information:** 1 Type and amount. 2 What it applies to. 3 Dates and limits. 4 Plain sentence preview
- **Components:** `PageHeader`, `CardBody`, `FormField`, `Autocomplete`, `DateRangePicker`, `CategoryLabel`, `StickyActionBar`
- **Interactions:** The preview sentence updates while typing: "ลด 10% สำหรับเค้กสำเร็จรูป 1–31 ม.ค."
- **Empty:** Not used
- **Loading:** Skeleton when editing
- **Error:** Server errors show at the top of the form and beside the field; typed data is never lost
- **Responsive:** Phone: one column, preview in the bottom bar

### Catalog

#### Product list

`/product` · Page exists, table not connected

- **Purpose:** Browse and maintain everything on sale.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Photo and name. 2 Category. 3 Price. 4 Stock. 5 On sale or not
- **Components:** `PageHeader`, `DataTable`, `SearchInput`, `FilterBar`, `FilterChip`, `ProductImage`, `CategoryLabel`, `PriceDisplay`, `StatusBadge`, `ConfirmDialog`, `ErrorState`
- **Interactions:** Filter by category, tag and status. Switch on or off in the row. Copy or delete from the menu
- **Empty:** "ยังไม่มีสินค้า" with "สร้างสินค้า"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards with photo, name, price and switch

#### Product detail

`/product/[id]` · New

- **Purpose:** Check one product as it stands, without opening a form.
- **Layout:** Detail
- **Wireframe:** [Detail](#wireframe-detail)
- **Order of information:** 1 Photos, name, status. 2 Variants with price and stock. 3 Options and add-ons. 4 Description, allergens, lead time
- **Components:** `PageHeader`, `ImageGallery`, `StatusBadge`, `CategoryLabel`, `DataTable`, `PriceDisplay`, `StockLevelIndicator`, `CardBody`
- **Interactions:** Edit, view in shop, adjust stock for a variant
- **Empty:** Missing parts show "เพิ่ม…" links
- **Loading:** Skeleton
- **Error:** Not found: link back to products
- **Responsive:** Phone: photos on top, sections stack

#### Create or edit product

`/product/create, /product/edit/[id]` · Create exists

- **Purpose:** Describe a product fully in one form.
- **Layout:** Form
- **Wireframe:** [Form](#wireframe-form)
- **Order of information:** 1 Category type and name. 2 Photos. 3 Options. 4 Variants with price and stock. 5 Add-ons. 6 Lead time, allergens, tags
- **Components:** `PageHeader`, `CardBody`, `FormField`, `ImageUpload`, `Autocomplete`, `SortableList`, `FormTable`, `ProductOptionGroup`, `CategoryLabel`, `StickyActionBar`, `ConfirmDialog`
- **Interactions:** The category type is asked first, because it decides which sections appear. Live preview of options as customers see them. Warn before leaving with unsaved changes
- **Empty:** No options: the product has one price
- **Loading:** Skeleton when editing; photos show upload progress
- **Error:** Server errors show at the top of the form and beside the field; typed data is never lost
- **Responsive:** Phone: sections fold, variant table scrolls sideways, save stays at the bottom

#### Product categories

`/product-category` · Exists

- **Purpose:** Keep the category list tidy.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Name. 2 Products inside. 3 Status
- **Components:** `PageHeader`, `DataTable`, `SearchInput`, `StatusBadge`, `ConfirmDialog`, `CategoryLabel`, `ErrorState`
- **Interactions:** Create and edit on the existing form pages. Deleting a category in use is blocked, with the count
- **Empty:** "ยังไม่มีหมวดหมู่"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards

#### Product tags

`/product-tag` · Exists

- **Purpose:** Maintain tags. Occasions such as birthdays are tags too.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Name. 2 Products using it. 3 Status
- **Components:** `PageHeader`, `DataTable`, `SearchInput`, `StatusBadge`, `ConfirmDialog`, `ErrorState`
- **Interactions:** Create, edit, switch off
- **Empty:** "ยังไม่มีแท็ก"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards

#### Option groups

`/product-variant` · Exists, shown as "กลุ่มตัวเลือก"

- **Purpose:** Define questions such as Size once and reuse them.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Group name. 2 Its values. 3 How it displays. 4 Products using it
- **Components:** `PageHeader`, `DataTable`, `SearchInput`, `StatusBadge`, `SortableList`, `ProductOptionGroup`, `ConfirmDialog`, `ErrorState`
- **Interactions:** Add, rename and reorder values. Preview as customers see it. Show which products change before saving
- **Empty:** "ยังไม่มีกลุ่มตัวเลือก"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards; values wrap

#### Set list

`/product-set` · New

- **Purpose:** Browse gift sets and their contents.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Photo and name. 2 Items inside. 3 Price and saving. 4 Status
- **Components:** `PageHeader`, `DataTable`, `SearchInput`, `FilterBar`, `ProductImage`, `PriceDisplay`, `StatusBadge`, `ErrorState`
- **Interactions:** A set with a sold out item shows a warning
- **Empty:** "ยังไม่มีเซ็ตสินค้า" with "สร้างเซ็ต"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards

#### Create or edit set

`/product-set/create, /product-set/edit/[id]` · New

- **Purpose:** Build a set and decide what customers may change.
- **Layout:** Form
- **Wireframe:** [Form](#wireframe-form)
- **Order of information:** 1 Name and photos. 2 Items and amounts. 3 For each item: fixed, swap or customize. 4 Set price against separate prices
- **Components:** `PageHeader`, `CardBody`, `FormField`, `ImageUpload`, `Autocomplete`, `SortableList`, `QuantityStepper`, `ProductOptionGroup`, `PriceSummary`, `StickyActionBar`
- **Interactions:** Add items by search, reorder them, set the swap choices and added price for each
- **Empty:** No items: "เพิ่มสินค้าอย่างน้อย 2 ชิ้น"
- **Loading:** Skeleton when editing
- **Error:** Server errors show at the top of the form and beside the field; typed data is never lost
- **Responsive:** Phone: each item is a folding card

### Operations

#### Inventory overview

`/inventory` · Exists for products

- **Purpose:** Know what is running out, then fix the number.
- **Layout:** List
- **Wireframe:** [List with side sheet (Inventory)](#wireframe-list-with-side-sheet-inventory)
- **Order of information:** 1 Low and out of stock. 2 Amount left against the reorder point. 3 Last change
- **Components:** `PageHeader`, `StatCard`, `InventoryTable`, `StockLevelIndicator`, `StatusBadge`, `SearchInput`, `FilterBar`, `SideSheet`, `StockAdjustForm`, `StockMovementList`, `ProductImage`, `ErrorState`
- **Interactions:** Tabs: products, ingredients. A row opens a sheet to adjust stock and read its history
- **Empty:** "ยังไม่มีสินค้าในคลัง"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards sorted by lowest first; sheet is full height

#### Ingredient list

`/inventory/ingredient` · New

- **Purpose:** Track flour, cream and boxes in their own units.
- **Layout:** List
- **Wireframe:** [List with side sheet (Inventory)](#wireframe-list-with-side-sheet-inventory)
- **Order of information:** 1 Name. 2 Amount and unit. 3 Reorder point. 4 Expiry date
- **Components:** `PageHeader`, `InventoryTable`, `StockLevelIndicator`, `StatusBadge`, `SideSheet`, `StockAdjustForm`, `FormField`, `ErrorState`
- **Interactions:** Add an ingredient in a sheet. Receive stock with an expiry date. Filter by expiring soon
- **Empty:** "ยังไม่มีวัตถุดิบ" with "เพิ่มวัตถุดิบ"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards

#### Stock movements

`/inventory/movement` · New

- **Purpose:** Trace why a number changed.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 When. 2 Item. 3 Change and result. 4 Reason and person
- **Components:** `PageHeader`, `StockMovementList`, `SearchInput`, `FilterBar`, `DateRangePicker`, `ErrorState`
- **Interactions:** Filter by item, reason, person and date
- **Empty:** "ยังไม่มีความเคลื่อนไหวในช่วงนี้"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: grouped by day

#### Production board

`/production` · New

- **Purpose:** Run the kitchen for one day.
- **Layout:** Board
- **Wireframe:** [Board](#wireframe-board)
- **Order of information:** 1 Due time. 2 Late jobs. 3 What to make. 4 Who is on it
- **Components:** `PageHeader`, `ProductionBoard`, `ProductionCard`, `StatusBadge`, `StaffAssignment`, `FilterBar`, `CustomizationSummary`
- **Interactions:** Move a card by dragging or from its stage menu. Filter by person or category. Change the day with previous and next. Undo for 5 seconds
- **Empty:** "วันนี้ไม่มีงานผลิต" with a link to the next busy day
- **Loading:** Three skeleton cards per stage
- **Error:** Failed move: the card goes back with a message
- **Responsive:** Phone: one stage at a time. Tablet, the likely kitchen device: 44px controls, columns scroll

#### Production calendar

`/production/calendar` · New

- **Purpose:** See busy days before accepting more work.
- **Layout:** Board
- **Wireframe:** [Production calendar](#wireframe-production-calendar)
- **Order of information:** 1 Jobs against capacity per day. 2 Closed days
- **Components:** `PageHeader`, `ProductionCalendar`, `ProductionCard`, `SideSheet`
- **Interactions:** A day opens its jobs in a sheet. Mark a day as full or closed
- **Empty:** Empty month still shows capacity
- **Loading:** Calendar skeleton
- **Error:** Retry above the calendar
- **Responsive:** Phone: list of days for one week

#### My tasks

`/production/task` · New

- **Purpose:** Show each person only their own work, in order.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Due time. 2 Cake. 3 Steps left
- **Components:** `PageHeader`, `ProductionTaskList`, `StatusBadge`, `FilterChip`
- **Interactions:** Tick steps. Finishing the last step offers to move the job on
- **Empty:** "ไม่มีงานค้าง"
- **Loading:** Skeleton rows
- **Error:** An unsaved tick shows "ยังไม่บันทึก" with retry
- **Responsive:** Built for phones and tablets first

#### Production details

`/production/[id]` · New

- **Purpose:** Everything needed to make one cake, and nothing else.
- **Layout:** Detail
- **Wireframe:** [Detail](#wireframe-detail)
- **Order of information:** 1 Due time and size. 2 Choices and message in large type. 3 Reference photos. 4 Allergy note. 5 Steps and people
- **Components:** `PageHeader`, `CustomizationSummary`, `ImageGallery`, `ProductionTaskList`, `StaffAssignment`, `Timeline`, `StatusBadge`
- **Interactions:** Opens as a sheet from the board, or as a page. Prints as a kitchen card without prices
- **Empty:** No photos: that section is left out
- **Loading:** Skeleton
- **Error:** Not found: link back to the board
- **Responsive:** Tablet: two columns, message in 20px type

#### Delivery and pickup schedule

`/delivery` · New

- **Purpose:** Get every order out on time.
- **Layout:** Board
- **Wireframe:** [Delivery schedule](#wireframe-delivery-schedule)
- **Order of information:** 1 Time slot. 2 Not ready but due soon. 3 Place or pickup name
- **Components:** `PageHeader`, `FulfillmentSchedule`, `DeliveryCard`, `StatusBadge`, `FilterChip`, `SearchInput`
- **Interactions:** Switch between delivery, pickup and both. Assign a driver. Hand over a pickup by order number
- **Empty:** "ไม่มีรายการส่งหรือรับในวันนี้"
- **Loading:** Skeleton per slot
- **Error:** Retry above the schedule
- **Responsive:** Phone: one column by time

#### Delivery details

`/delivery/[id]` · New

- **Purpose:** Finish one delivery, including when it fails.
- **Layout:** Detail
- **Wireframe:** [Detail](#wireframe-detail)
- **Order of information:** 1 Address and phone. 2 Time. 3 Items to carry. 4 Status
- **Components:** `PageHeader`, `DeliveryCard`, `CustomerInfoCard`, `OrderItemCard`, `Timeline`, `ImageUpload`, `ConfirmDialog`
- **Interactions:** Call, copy or open the address. Mark delivered with a photo. Mark failed with a reason and a new date
- **Empty:** Not used
- **Loading:** Skeleton
- **Error:** A failed update keeps the photo and offers retry
- **Responsive:** Built for a phone held in one hand

### Business

#### Staff list

`/staff` · New (replaces the dead `/user` link)

- **Purpose:** See who has access and their role.
- **Layout:** List
- **Wireframe:** [List](#wireframe-list)
- **Order of information:** 1 Name. 2 Role. 3 Active or not
- **Components:** `PageHeader`, `DataTable`, `StatusBadge`, `SearchInput`, `ConfirmDialog`, `ErrorState`
- **Interactions:** Invite by email. Switch off access after confirming
- **Empty:** Only the owner: "เชิญพนักงานคนแรก"
- **Loading:** 10 skeleton rows; filters stay usable
- **Error:** `ErrorState` inside the table with retry; filters are kept
- **Responsive:** Phone: cards

#### Staff profile

`/staff/[id]` · New

- **Purpose:** Update one person, their role and contact.
- **Layout:** Detail
- **Wireframe:** [Detail](#wireframe-detail)
- **Order of information:** 1 Name, role, status. 2 Contact. 3 Work this week
- **Components:** `PageHeader`, `CardBody`, `FormField`, `StatusBadge`, `ProductionTaskList`
- **Interactions:** Change role, with a summary of what they gain or lose
- **Empty:** No work: "ยังไม่มีงาน"
- **Loading:** Skeleton
- **Error:** Not found: link back to staff
- **Responsive:** Phone: one column

#### Roles and permissions

`/staff/role` · New

- **Purpose:** Decide what each role can see and do.
- **Layout:** Form
- **Wireframe:** [Form](#wireframe-form)
- **Order of information:** 1 Role. 2 Permissions by menu group. 3 People affected
- **Components:** `PageHeader`, `CardBody`, `FormTable`, `FormField`, `ConfirmDialog`
- **Interactions:** A table of areas against view, edit and manage. Owner is locked
- **Empty:** Default roles are always present
- **Loading:** Skeleton
- **Error:** Server errors show at the top of the form and beside the field; typed data is never lost
- **Responsive:** Phone: one role at a time, areas as folding rows

#### Sales report

`/report/sales` · New

- **Purpose:** Answer: How much was sold, of what, and when?
- **Layout:** Report
- **Wireframe:** [Report](#wireframe-report)
- **Order of information:** 1 Sales total and change. 2 Trend. 3 By category. 4 Top products
- **Components:** `PageHeader`, `DateRangePicker`, `StatCard`, `ChartCard`, `DataTable`
- **Interactions:** Compare with the previous period. Each chart can be read as a table. Download the table
- **Empty:** "ไม่มียอดขายในช่วงนี้" with a shortcut to a wider range
- **Loading:** Skeleton per card
- **Error:** Each card fails alone with retry
- **Responsive:** Phone: figures, then charts, then the table

#### Order report

`/report/order` · New

- **Purpose:** Answer: How many orders came in, and how many were cancelled?
- **Layout:** Report
- **Wireframe:** [Report](#wireframe-report)
- **Order of information:** 1 Orders and average value. 2 By status. 3 By channel and method. 4 Busy days
- **Components:** `PageHeader`, `DateRangePicker`, `StatCard`, `ChartCard`, `DataTable`
- **Interactions:** Compare with the previous period. Each chart can be read as a table. Download the table
- **Empty:** "ไม่มีออเดอร์ในช่วงนี้" with a shortcut to a wider range
- **Loading:** Skeleton per card
- **Error:** Each card fails alone with retry
- **Responsive:** Phone: figures, then charts, then the table

#### Inventory report

`/report/inventory` · New

- **Purpose:** Answer: What is used, wasted and worth holding?
- **Layout:** Report
- **Wireframe:** [Report](#wireframe-report)
- **Order of information:** 1 Waste. 2 Usage trend. 3 Slow items
- **Components:** `PageHeader`, `DateRangePicker`, `StatCard`, `ChartCard`, `DataTable`
- **Interactions:** Compare with the previous period. Each chart can be read as a table. Download the table
- **Empty:** "ไม่มีความเคลื่อนไหวในช่วงนี้" with a shortcut to a wider range
- **Loading:** Skeleton per card
- **Error:** Each card fails alone with retry
- **Responsive:** Phone: figures, then charts, then the table

#### Production report

`/report/production` · New

- **Purpose:** Answer: Is the kitchen on time?
- **Layout:** Report
- **Wireframe:** [Report](#wireframe-report)
- **Order of information:** 1 On time share. 2 Jobs per day against capacity. 3 Late jobs by reason
- **Components:** `PageHeader`, `DateRangePicker`, `StatCard`, `ChartCard`, `DataTable`
- **Interactions:** Compare with the previous period. Each chart can be read as a table. Download the table
- **Empty:** "ไม่มีงานผลิตในช่วงนี้" with a shortcut to a wider range
- **Loading:** Skeleton per card
- **Error:** Each card fails alone with retry
- **Responsive:** Phone: figures, then charts, then the table

### Settings

#### Store profile

`/setting` · New (fixes a dead link)

- **Purpose:** Shop details that customers see.
- **Layout:** Form
- **Wireframe:** [Form](#wireframe-form)
- **Order of information:** 1 Name and logo. 2 Contact. 3 Opening hours and closed days. 4 Address
- **Components:** `PageHeader`, `CardBody`, `FormField`, `ImageUpload`, `StickyActionBar`
- **Interactions:** Preview how it looks in the shop footer
- **Empty:** Required fields are marked
- **Loading:** Skeleton
- **Error:** Server errors show at the top of the form and beside the field; typed data is never lost
- **Responsive:** Phone: one column

#### General settings

`/setting/general` · New

- **Purpose:** Rules that the shop and OMS both show.
- **Layout:** Form
- **Wireframe:** [Form](#wireframe-form)
- **Order of information:** 1 Lead time per category. 2 Jobs per day. 3 Time slots. 4 Delivery area and fees. 5 Low stock level
- **Components:** `PageHeader`, `CardBody`, `FormField`, `FormTable`, `QuantityStepper`, `StickyActionBar`
- **Interactions:** Each rule says where customers will see it
- **Empty:** Defaults are filled in
- **Loading:** Skeleton
- **Error:** Server errors show at the top of the form and beside the field; typed data is never lost
- **Responsive:** Phone: one column, sections fold

#### Display preferences

`/setting/display` · New

- **Purpose:** Personal view settings on this device.
- **Layout:** Form
- **Wireframe:** [Form](#wireframe-form)
- **Order of information:** 1 Rows per page. 2 Start page. 3 Sidebar open or closed
- **Components:** `PageHeader`, `CardBody`, `FormField`
- **Interactions:** Applies at once, with no save button
- **Empty:** Not used
- **Loading:** Not used
- **Error:** If the choice can't be stored, say it lasts for this visit only
- **Responsive:** Phone: one column

### Access

#### Sign in

`/login` · Exists

- **Purpose:** Let staff in.
- **Layout:** Form
- **Wireframe:** [Sign in](#wireframe-sign-in)
- **Order of information:** 1 Email and password. 2 Forgotten password
- **Components:** `FormField`
- **Interactions:** Show password. Errors sit above the button
- **Empty:** Not used
- **Loading:** Button shows progress
- **Error:** "อีเมลหรือรหัสผ่านไม่ถูกต้อง", without saying which
- **Responsive:** Phone: the photo is left out (it currently takes half the screen)
