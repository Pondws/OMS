# Production

From confirmed order to a checked cake. Every view sorts by the same three things: date, finish time, priority.

| Page | Screens | Address |
|---|---|---|
| [Production overview](#production-overview) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Production) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Production-m) | /production |
| [Production board](#production-board) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard-m) | /production/board |
| [Production calendar](#production-calendar) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionCalendar) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionCalendar-m) | /production/calendar |
| [Job list](#job-list) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionList) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionList-m) | /production/jobs |
| [Job details](#job-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail-m) | Panel over any production view, /production/jobs/311 |

## Production overview

Judge whether today will finish on time.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Production) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Production-m)
- **Address:** /production
- **Who:** Admin, Manager, kitchen. Staff can view
- **Controls:** [Production](./20-interaction-specifications.md#production)

### Layout

| Region | Content |
|---|---|
| Header | Day switch, jobs done against capacity, สร้างงาน |
| Late alert | Names the jobs and the reason |
| Figures | Due in 2 hours, in progress, waiting for quality check, on time over 7 days |
| Day plan | One row per person, plus a row for jobs without anyone. Blocks show product category and status; a line marks the current time |
| Bottom | Ingredients needed today against stock, and load for the next 7 days |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “วันนี้ไม่มีงานผลิต” with the next day that has work

### Tablet and phone

- **768 to 1023px:** Day plan scrolls sideways with names fixed.
- **Below 768px:** Day plan becomes a list by time. Figures in two columns.

## Production board

Move jobs through the day.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard-m)
- **Address:** /production/board
- **Who:** Same
- **Controls:** [Production](./20-interaction-specifications.md#production)

### Layout

| Region | Content |
|---|---|
| Filters | All, due today, priority, staff, category |
| Columns | รอจัดคิว, จัดคิวแล้ว, กำลังทำ, พักงาน, เสร็จแล้ว, with counts. Cancelled jobs are hidden behind a filter |
| Card | Finish time first, product, category, priority, short specification, cake message, people, next action |

### Rules

- Moves allowed: รอจัดคิว to จัดคิวแล้ว, จัดคิวแล้ว to กำลังทำ, กำลังทำ to พักงาน and back, and any of them to รอจัดคิว. เสร็จแล้ว can be reached only through the quality check, never by dropping a card.
- Every move by dragging is also in the card's menu as ย้ายไป.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** An empty column keeps its width and says “ไม่มีงาน”
- **Error:** The card returns to its column and a toast says why

### Tablet and phone

- **768 to 1023px:** Columns scroll sideways, three visible.
- **Below 768px:** One column at a time, chosen with chips. No dragging; the card's button and menu do the move.

## Production calendar

Find room, and see full days before accepting an order.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionCalendar) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionCalendar-m)
- **Address:** /production/calendar
- **Who:** Same
- **Controls:** [Production](./20-interaction-specifications.md#production)

### Layout

| Region | Content |
|---|---|
| Month | Each day: jobs against capacity, a load bar, room left, and the largest group of work |
| Closed days | Locked, with the holiday's name |

### Rules

- Load levels: up to 79% has room, 80 to 99% is nearly full, 100% is full. Each has a word as well as a color.

### Tablet and phone

- **768 to 1023px:** Same month with shorter labels.
- **Below 768px:** Week list: one row per day with the bar, tap to see its jobs.

## Job list

Search and sort jobs.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionList) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionList-m)
- **Address:** /production/jobs
- **Who:** Same
- **Controls:** [Production](./20-interaction-specifications.md#production)

### Layout

| Region | Content |
|---|---|
| Filters | Search, status, staff, category, priority |
| Groups | Today, then upcoming |
| Table | Finish time, job, product, category, priority, person, status |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **No match:** Offers to clear the filters

### Tablet and phone

- **768 to 1023px:** Category leaves the table.
- **Below 768px:** Cards.

## Job details

Everything a baker needs, without prices.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail-m)
- **Address:** Panel over any production view, /production/jobs/311
- **Who:** Same
- **Controls:** [Production](./20-interaction-specifications.md#production)

### Layout

| Region | Content |
|---|---|
| Top | Status, priority, category, finish time |
| Warnings | Allergy, always first |
| Cake message | Largest text on the panel |
| Specification and photos | Options in the order they are used, reference images |
| Checklist | Standard steps with who and when, progress |
| Ingredients | Needed and remaining |
| People, notes | Assigned staff, notes between shop and kitchen |
| Footer | พิมพ์ใบงาน, พักงาน, ส่งตรวจคุณภาพ |

### Rules

- Prices, the customer's phone number and address are never shown here.

### Tablet and phone

- **768 to 1023px:** Panel takes 70% of the width.
- **Below 768px:** Full screen. Check boxes are 48px tall for floury hands.

## Dialogs

Screens: [ProductionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDialogs). Controls: [Production](./20-interaction-specifications.md#production).

- Assign staff: shows each person's load.
- Quality check: every check plus a photo before passing; failing needs a reason and sends the job back to กำลังทำ.
- Completed: what changed, undo until the dialog closes.
- Put on hold: reason always required, can notify sales.
- Schedule: date, finish time, priority, and how full that day is.


## Job status

| Status | Meaning | How it is reached | Effect on the order |
|---|---|---|---|
| รอจัดคิว (Pending) | No date or no person | Job created | None |
| จัดคิวแล้ว (Scheduled) | Date, time and person set | Schedule | None |
| กำลังทำ (In progress) | Someone is working | Start, or check failed | กำลังผลิต |
| พักงาน (On hold) | Waiting for something, with a reason | Put on hold | None; sales can be told |
| เสร็จแล้ว (Completed) | Passed the quality check | Quality check only | พร้อมส่งหรือรับ when all jobs are done |
| ยกเลิก (Cancelled) | Not needed | Order or job cancelled | None |

Baking, decorating and packing are checklist steps inside a job, not statuses. A small shop does several at once, and moving a card for each would only add work. Waiting for the check is shown on the card while the job is still กำลังทำ.
