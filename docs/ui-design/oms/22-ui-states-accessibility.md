# UI states and accessibility

Drawn on [States](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-States) and [Components](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Components). Target: WCAG 2.2 AA.

## States of controls

| State | Look | Rule |
|---|---|---|
| Default | White or surface, strong enough border | Control edges reach 3:1 against white |
| Hover | Slightly darker or pale pink ground | Only a hint; never the only way to find something |
| Focus | 2px rose ring with a 2px gap | Always visible, and never hidden under fixed bars |
| Active | One step darker while pressed | Under 100 ms |
| Selected | Rose border, pale pink ground and a check mark | Never color alone |
| Disabled | Muted ground, secondary text | Says why, and stays readable by screen readers |
| Loading | Spinner and what is happening | Keeps its size, can't be pressed twice |
| Error | Error border, icon and message | Message says how to fix it |
| Success | Check mark and word | Goes away by itself only when nothing must be read |

## States of pages

| State | What it shows | Example |
|---|---|---|
| Loading | Skeleton in the page's shape after 300 ms. Filters already work | All lists |
| Empty, first use | Why it is empty and one button to begin | “ยังไม่มีออเดอร์” |
| Empty, no match | Which filter hides the results, with a button to remove it | “ไม่พบ ‘สมหญิง’” |
| Empty, finished | Good news | “อ่านครบแล้ว” |
| Error | What failed, whether work is safe, ลองอีกครั้ง | “โหลดออเดอร์ไม่สำเร็จ” |
| Part failed | Only that card shows the error | Dashboard, reports |
| No access | Which role can open it | “คุณไม่มีสิทธิ์ดูรายงาน” |
| Offline | Line under the topbar | Everywhere |
| Success | Toast, with เลิกทำ where possible | “บันทึกแล้ว” |

## By module

| Module | Empty | Error | Success |
|---|---|---|---|
| Dashboard | Three first steps | Each card alone | – |
| Orders | สร้างออเดอร์ | List keeps filters; form keeps the draft | Toast with the order number |
| Products, sets | Four types, or what a set is | Problems link to fields | ดูหน้าร้าน |
| Custom cakes | One empty answer to start | Which question has no answer left | Names the templates changed |
| Inventory | เพิ่มรายการแรก | Stock changed meanwhile: shows both numbers | Quantity before and after |
| Production | Next day with work | Card returns, with the reason | Undo |
| Delivery | Next day with stops | Report kept on the phone | Undo |
| Customers | Add or import | Same number: offers the customer | Toast |
| Discounts | สร้างส่วนลด | Overlap or dates | Toast |
| Payments | “ไม่มียอดค้าง” | Amounts don't match | Toast with the amount |
| Staff | Never empty | Last admin | Toast |
| Reports | Longer range | Each card alone | File name |
| Notifications | “อ่านครบแล้ว” | List keeps what it had | Undo |
| Settings | – | Problems on top | Toast |

## Contrast

Measured with the palette in the brief.

| Text | On | Ratio | Use |
|---|---|---|---|
| Primary text #30343B | White | 12.5:1 | Everything that must be read |
| Primary #A94360 | White | 5.7:1 | Buttons, links, current item |
| Secondary text #74747A | White | 4.64:1 | Supporting text |
| Secondary text #74747A | Surface #FFFDFB | 4.58:1 | Supporting text |
| Secondary text #74747A | Muted #F3F3F0 | 4.18:1, fails | Not used. #58585F instead, 6.35:1 |
| Error #A63D3D | White, error tint | 6.26:1, 4.65:1 | Errors, delete |
| Warning #7A4A00 | Warning tint | 5.76:1 | Warnings, late, low |

Error and primary are both dark pink reds. Destructive buttons are therefore never solid: they are a pale red ground with an icon and a verb.

## Keyboard

| Place | Keys |
|---|---|
| Anywhere | Tab and Shift + Tab, skip link first, Ctrl or Cmd + K for search, Ctrl or Cmd + B for the menu |
| Tabs, radio, cards to choose | Arrow keys |
| Menus, selects, comboboxes | Arrow keys, letters, Enter, Escape |
| Dialog, drawer | Focus starts inside, stays inside, and returns to the button. Escape closes |
| Calendar | Arrow keys for days, Page Up and Down for months, Home and End for the week |
| Table | Tab to controls. A row's name is the link |
| Board | Tab to a card, Enter opens, menu ย้ายไป moves |
| Charts | Arrow keys between points, and a table view |

Focus moves with the work: to the first error after saving, to the step's heading after ถัดไป, to the next chip after one is removed.

## Names and announcements

- Each field has a visible label. Optional ones say (ไม่บังคับ).
- Icon buttons have names that include the thing: “เมนู #1042”, “ลบ คุกกี้เนยสด”.
- Status is read as a word; the icon is left out.
- Result counts, totals, saved drafts and toasts are announced politely. Errors are announced at once.
- Money is read in full: 1,430 บาท.
- The page title follows the content: “#1042 · ออเดอร์”.

## Errors

1. Say what is wrong and what to do: “ขั้นต่ำ ฿1,225”, not “ข้อมูลไม่ถูกต้อง”.
2. Beside the field, and listed on top when there are several.
3. Never clear what was typed.
4. Check when leaving a field, and again when saving. Never while someone is still typing the first time.

## Motion, time and senses

- Movement lasts 150 to 250 ms. With reduced motion on, things appear in place.
- Undo waits while the toast is hovered or focused. Time slots held for 15 minutes can be extended.
- Nothing needs dragging, color, sound or a photo alone. Every photo has a description, and every color its name.
- Thai text has line heights of at least 1.5, so vowels and tone marks are never cut.
