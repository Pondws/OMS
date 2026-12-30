# Interaction specifications

> **For the OMS, use [the oms folder](./oms/00-overview.md).** It replaces the OMS controls here. Statuses, roles and pages changed there.

**Status:** proposed, design only. What every control does, on every page.

1. [Rules for everything](#rules-for-everything)
2. [Status changes](#status-changes)
3. [Overlays](#overlays)
4. [Primitives](#primitives)
5. [Components](#components)
6. [OMS pages, control by control](#oms-pages-control-by-control)
7. [Storefront pages, control by control](#storefront-pages-control-by-control)

Where two entries differ, the page entry wins over the component, and the component wins over the rules.

## Rules for everything

### Feedback

| Moment | What the person sees |
|---|---|
| Within 0.1 seconds | The control reacts: pressed, ticked or dimmed |
| Over 0.3 seconds | Progress in the button, or a skeleton in the content |
| Over 8 seconds | "ใช้เวลานานกว่าปกติ", with a way to stop or retry |
| Success, stays on the page | A toast for 5 seconds, and the page shows the new state |
| Success, moves on | The next page is the confirmation; a toast names what was saved |
| Failure | A message where it happened: what failed, what is safe, what to do. Never only a toast |
| Nothing to show | `EmptyState` with a next step |

### Which safety net

| If the action | Use | Examples |
|---|---|---|
| Can be reversed | Do it, offer "เลิกทำ" for 5 seconds | Move a job, pause a discount, remove from the cart |
| Can't be reversed, or affects other people | Confirmation that names the record | Delete, cancel an order, change a role |
| Moves money | Confirmation with the amount and a reason | Refund |
| Would lose typing | OV-17 | Leaving a changed form |
| Is a normal save | Nothing extra | Save a product |

The safe choice has the focus when a destructive confirmation opens. The confirm button names the action, never "ตกลง".

### Validation

1. Check a field when the person leaves it, not on each letter.
2. After an error, check again while they fix it.
3. On submit, check everything, focus the first error, and list them on top when there are two or more.
4. Submit stays active. People learn what is missing by pressing it. Exceptions: a required reason in a dialog, and a stock amount not yet typed.
5. Never clear what was typed. The only exception is a password after a failed sign in.
6. Messages say what to do.

| Value | Rule | Message |
|---|---|---|
| Required | Not empty | "กรุณากรอก…" or "กรุณาเลือก…" |
| Thai phone | 9 or 10 digits, starting with 0; spaces and dashes are removed | "กรอกเบอร์โทรให้ครบ เช่น 081 234 5678" |
| Email | Has a name, @ and a domain | "ตรวจสอบอีเมล เช่น name@example.com" |
| Price | Above 0, up to 2 decimals; add-ons can be 0 | "ราคาต้องมากกว่า 0" |
| Amount | Whole number in range | "เหลือ 3 ชิ้น" |
| Reason | 1 to 500 characters | "กรุณาระบุเหตุผล" |
| Photo | JPEG, PNG or WebP, under the size shown | "ไฟล์ใหญ่เกินไป" with the file name |
| Date | Not before the earliest date, not full or closed | The reason beside that date |

### Disabled controls

A control is disabled only when pressing it can never help right now. The reason is in text beside or under it, not only in a tooltip. A control the role may never use is left out instead.

### Pressing twice

While working, a button ignores more presses. Orders, payments and refunds are sent once; after a lost connection the page checks what happened before allowing another try.

### Two people at once

If someone else changed the record: "มีคนแก้ไขแล้วเมื่อ 14:32 โดย สมชาย". The person can see the new version, and what they typed is kept beside it.

### No connection

A banner says "ไม่มีการเชื่อมต่อ". Reading still works for what is loaded. Production steps and deliveries are kept and sent later, marked "ยังไม่บันทึก". Other saves wait, with the form kept.

### Hover and keyboard

- Hover adds a tint or shadow, never information that exists nowhere else.
- Tab moves between controls; Enter and Space press; Escape closes the top overlay.
- Each drag has a button or menu that does the same.
- Where no table below says otherwise, right click, long press and double click do nothing of their own.

### Toasts

One at a time, at the bottom, above any sticky bar. They wait while the pointer or focus is on them. Those with "เลิกทำ" are reached with Tab.

## Status changes

Labels and colors are in [03-component-system.md](./03-component-system.md#status-lists). These tables say which button causes each change on screen. They are not server rules.

### Order

| From | Button | To | Asks first | Also changes on screen |
|---|---|---|---|---|
| New | Placed by a customer or staff | รอชำระเงิน | – | Shows in "รอชำระเงิน" and on the calendar |
| รอชำระเงิน | Payment complete, or ยืนยันออเดอร์ | ยืนยันแล้ว | Only when nothing is paid | Main button becomes เริ่มผลิต |
| ยืนยันแล้ว | เริ่มผลิต | กำลังผลิต | If a required choice is missing it stops | Jobs appear in รอคิว; the customer can no longer cancel |
| กำลังผลิต | พร้อมส่ง or พร้อมรับ, or the last job done | พร้อมส่งหรือรับ | If jobs are unfinished | Delivery card becomes ready |
| พร้อมส่งหรือรับ | ออกส่ง | กำลังจัดส่ง | – | Needs a driver |
| พร้อมส่งหรือรับ | มอบสินค้า | สำเร็จ | OV-28 | Pickup becomes รับแล้ว |
| กำลังจัดส่ง | ส่งแล้ว | สำเร็จ | OV-26 | Delivery becomes ส่งแล้ว |
| กำลังจัดส่ง | ส่งไม่สำเร็จ, then นำกลับร้าน or นัดใหม่ | พร้อมส่งหรือรับ | OV-27 | Delivery shows the reason |
| พร้อมส่งหรือรับ | ปิดออเดอร์ | สำเร็จ | If a balance is due | For orders handed over without the schedule |
| รอชำระเงิน, ยืนยันแล้ว | ยกเลิกออเดอร์ | ยกเลิก | OV-11, reason | Jobs and delivery leave; refund if paid |
| กำลังผลิต, พร้อมส่งหรือรับ | ยกเลิกออเดอร์, owner or manager | ยกเลิก | OV-11, reason | Same, and asks about waste |

Undo for 5 seconds follows each change that has no dialog. สำเร็จ and ยกเลิก are final.

### Payment

| From | Button | To | Asks first | Customer sees |
|---|---|---|---|---|
| ยังไม่ชำระ | Card or PromptPay succeeds | ชำระแล้ว | – | "ชำระแล้ว" at once |
| ยังไม่ชำระ | Customer uploads a slip | รอตรวจสลิป | – | "ร้านกำลังตรวจสลิป" |
| ยังไม่ชำระ | บันทึกรับเงิน for the full balance | ชำระแล้ว | OV-13 | Payment in the order |
| ยังไม่ชำระ | บันทึกรับเงิน for part | ยังไม่ชำระ, with the balance | OV-13 | "ชำระแล้ว ฿500 เหลือ ฿1,030" |
| รอตรวจสลิป | ยืนยันยอด | ชำระแล้ว | OV-09 | "ชำระแล้ว" |
| รอตรวจสลิป | ไม่ผ่าน | ยังไม่ชำระ | OV-09, reason | The reason, and "อัปโหลดสลิปใหม่" |
| ชำระแล้ว | คืนเงิน for all | คืนเงินแล้ว | OV-12, reason | Amount and date |
| ชำระแล้ว | คืนเงิน for part | ชำระแล้ว, refund in the history | OV-12, reason | Amount and date |

### Production job

| From | Button | To | Asks first |
|---|---|---|---|
| รอคิว | ย้ายไปกำลังอบ | กำลังอบ | – |
| กำลังอบ | ย้ายไปกำลังแต่ง | กำลังแต่ง | – |
| กำลังแต่ง | ย้ายไปตรวจงาน | ตรวจงาน | – |
| ตรวจงาน | เสร็จแล้ว | เสร็จแล้ว | Only with open steps |
| ตรวจงาน | กลับไปแก้ | กำลังแต่ง | – |
| Any | OV-22 | Any other stage | Only to เสร็จแล้ว with open steps |
| Any | แจ้งปัญหา | Same stage, marked "ติดปัญหา" | Reason |

Products that need no baking can go straight to ตรวจงาน from OV-22.

### Delivery and pickup

| From | Button | To | Asks first |
|---|---|---|---|
| รอจัดส่ง | ออกส่ง | กำลังจัดส่ง | – |
| กำลังจัดส่ง | ส่งแล้ว | ส่งแล้ว | OV-26 |
| กำลังจัดส่ง | ส่งไม่สำเร็จ | ส่งไม่สำเร็จ | OV-27 |
| ส่งไม่สำเร็จ | นัดใหม่ | รอจัดส่ง, new date | OV-10 |
| รอเตรียม | Order becomes ready | พร้อมรับ | – |
| พร้อมรับ | มอบสินค้า | รับแล้ว | OV-28 |
| พร้อมรับ | ไม่มารับ | ไม่มารับ | OV-28, note |
| ไม่มารับ | นัดใหม่ | พร้อมรับ, new date | OV-10 |

### Stock

| Status | When | Changes by |
|---|---|---|
| มีสินค้า | Above the reorder point | Receive, count, return |
| ใกล้หมด | At or under the reorder point | Sale, damaged, count |
| หมด | 0 | Sale, damaged, count |

The status follows the number. Nobody sets it by hand.

## Overlays

Every dialog, sheet, drawer, menu and popover, with what each of its controls does.

### OV-01 Navigation drawer

Drawer, left, OMS. Opened from: Menu and top bar.

- **Shows:** The menu groups and account
- **Controls:** Menu item: goes there and closes. Close, outside tap, Escape: closes

### OV-02 Account menu

Dropdown, OMS. Opened from: Menu and top bar.

- **Shows:** Name, role, actions
- **Controls:** Display preferences (การแสดงผล): opens that page. Sign out (ออกจากระบบ): signs out to the sign in page, after OV-17 if a form has changes. Escape, outside click: closes

### OV-03 Alerts

Popover, OMS. Opened from: Menu and top bar.

- **Shows:** Late jobs, slips to review, low stock, failed deliveries
- **Controls:** Alert: opens its record. Mark all read (อ่านทั้งหมด): clears the count. Escape, outside click: closes

### OV-04 Search results

Popover, OMS. Opened from: Menu and top bar.

- **Shows:** Up to 5 orders, customers and products
- **Controls:** Result: opens it. See all (ดูทั้งหมด): opens the order list with that text. Arrow keys move, Enter opens, Escape closes. No match: "ไม่พบ"

### OV-05 Filters

Bottom sheet, phone, OMS. Opened from: Any list.

- **Shows:** The list's filters
- **Controls:** Show (แสดงผล 24 รายการ): applies and closes. Clear (ล้าง): empties the choices and stays open. Close: drops changes

### OV-06 Date range

Popover; bottom sheet on phones, both apps. Opened from: Any list, Create or edit discount, Any report, Store profile.

- **Shows:** Presets and a calendar
- **Controls:** Preset: applies and closes. Start then end: "ใช้ช่วงนี้" applies. Clear (ล้าง): removes it. Escape: drops changes

### OV-07 Row menu

Dropdown, OMS. Opened from: Any list.

- **Shows:** The page's row actions
- **Controls:** Action: as listed for the page. Escape, outside click: closes

### OV-08 Order menu

Dropdown, OMS. Opened from: Order details.

- **Shows:** Change date, edit address, refund, cancel order
- **Controls:** Change date: OV-10. Edit address (แก้ที่อยู่): OV-33. Refund (คืนเงิน): OV-12. Cancel order: OV-11. Unavailable ones are disabled with a reason

### OV-09 Review slip

Dialog, OMS. Opened from: Order details.

- **Shows:** Slip picture beside the amount, name and time expected
- **Controls:** Approve (ยืนยันยอด): payment to "ชำระแล้ว", closes, undo for 5 seconds. Reject (ไม่ผ่าน): asks for a reason, then payment returns to "ยังไม่ชำระ" and the customer sees the reason. Amount differs (ยอดไม่ตรง): records the amount typed and leaves the balance. Next slip (ถัดไป): shows the next one

### OV-10 Change date

Dialog, OMS. Opened from: Order details, OV-08, OV-27.

- **Shows:** Calendar, slots, reason
- **Controls:** Save (บันทึก): changes the date, moves the job and adds to history. Full day: warns and asks for a reason. Cancel: closes

### OV-11 Cancel order

Confirmation, destructive, OMS. Opened from: OV-08.

- **Shows:** Order number, what stops, the amount already paid
- **Controls:** Cancel order (ยกเลิกออเดอร์): needs a reason; status to "ยกเลิก". If money was paid, it continues to OV-12. Keep order (ไม่ยกเลิก): closes

### OV-12 Refund

Dialog, OMS. Opened from: OV-08, OV-11.

- **Shows:** Paid amount, refund amount, method, reason
- **Controls:** Refund (คืนเงิน ฿1,290): records it and adds to payment history. Amount is above 0 and at most what was paid; reason is required. Not now (ไว้ทีหลัง): closes; the order shows "ต้องคืนเงิน"

### OV-13 Record payment

Dialog, OMS. Opened from: Order details, OV-28.

- **Shows:** Balance, method, amount, optional proof
- **Controls:** Save (บันทึก): adds the payment; at zero balance the status is "ชำระแล้ว". Amount is above 0 and at most the balance. Cancel: closes

### OV-14 Add item

Side sheet, OMS. Opened from: Create order.

- **Shows:** Product search, then its questions, message, add-ons, quantity
- **Controls:** Product: shows its questions. Add (เพิ่มในออเดอร์): checks answers, adds and closes. Add another (เพิ่มและเลือกต่อ): adds and returns to search. Back (กลับ): returns to search. Close: OV-17 if answers were given

### OV-15 New customer

Side sheet, OMS. Opened from: Create order, Customer list, OV-33.

- **Shows:** Name, phone, LINE, note
- **Controls:** Save (บันทึก): creates and closes. Phone already used: shows that customer with "ใช้คนนี้". Name and phone are required. Cancel: closes

### OV-16 Full day

Confirmation, OMS. Opened from: Create order.

- **Shows:** Jobs that day against the limit
- **Controls:** Take it anyway (รับเพิ่ม): needs a reason, keeps the date. Choose another day (เลือกวันอื่น): closes and returns to the calendar

### OV-17 Unsaved changes

Confirmation, both apps. Opened from: Menu and top bar, Any form, Inventory overview, Roles and permissions, Store profile and 6 more.

- **Shows:** What will be lost
- **Controls:** Keep editing (แก้ไขต่อ): closes; this is the default. Leave (ออกโดยไม่บันทึก): drops changes and goes on

### OV-18 Confirm action

Confirmation, OMS. Opened from: Any list, Order details, Customer profile, Discount list, Product list and 10 more.

- **Shows:** Names the record or count, and the effect
- **Controls:** Confirm (names the action, such as "ลบสินค้านี้"): does it, shows progress, closes. Failure: stays open with the reason. Cancel (ยกเลิก): closes; this is the default for deletes

### OV-19 Stock sheet

Side sheet, page stays usable, OMS. Opened from: Product detail, Inventory overview, Ingredient list, Stock movements.

- **Shows:** Amount left, adjust form, recent history
- **Controls:** Receive, damaged, count: changes the meaning of the amount. Save (บันทึก): updates the number and history, stays open. See all (ดูทั้งหมด): opens Stock movements. Close: OV-17 if an amount was typed

### OV-20 Ingredient

Side sheet, OMS. Opened from: Ingredient list.

- **Shows:** Name, unit, reorder point, opening amount
- **Controls:** Save (บันทึก): adds or updates and closes. Name must be unique; the unit locks after the first movement. Cancel: closes

### OV-21 Production details

Side sheet, OMS. Opened from: Production board.

- **Shows:** The details page in short
- **Controls:** Next stage, steps, assign: as on the page. Open full page (เปิดเต็มหน้า): goes there. Close: returns to the board

### OV-22 Move job

Dropdown, OMS. Opened from: Production board.

- **Shows:** The other stages
- **Controls:** Stage: moves the job. Going back a stage is allowed and recorded. Escape: closes

### OV-23 Assign people

Popover; sheet on phones, OMS. Opened from: Production board, Production details.

- **Shows:** Staff with today's load
- **Controls:** Person: adds or removes at once. Done (เสร็จ): closes. Nobody is allowed

### OV-24 Day jobs

Side sheet, OMS. Opened from: Production calendar.

- **Shows:** Jobs and capacity for the day
- **Controls:** Job: opens it. Open board (เปิดบอร์ด). Edit capacity (ปรับจำนวนที่รับได้): OV-25. Close: closes

### OV-25 Day capacity

Dialog, OMS. Opened from: Production calendar, OV-24.

- **Shows:** Jobs allowed, or closed
- **Controls:** Save (บันทึก): the storefront calendar follows. Below the jobs already booked: warns, keeps those orders. Cancel: closes

### OV-26 Mark delivered

Bottom sheet on phones, dialog elsewhere, OMS. Opened from: Delivery and pickup schedule, Delivery details.

- **Shows:** Receiver name, optional photo
- **Controls:** Confirm (ยืนยันส่งแล้ว): delivery to "ส่งแล้ว", order to "สำเร็จ". Balance due: shows the amount to collect first. No signal: keeps the photo and retries. Cancel: closes

### OV-27 Could not deliver

Dialog, OMS. Opened from: Delivery details.

- **Shows:** Reason and what next
- **Controls:** Save (บันทึก): delivery to "ส่งไม่สำเร็จ". New date (นัดใหม่): continues to OV-10. Return to shop (นำกลับร้าน): order back to "พร้อมส่งหรือรับ". Reason is required. Cancel: closes, nothing changes

### OV-28 Hand over

Dialog, OMS. Opened from: Delivery and pickup schedule.

- **Shows:** Order number, name, items, balance
- **Controls:** Confirm (มอบสินค้าแล้ว): pickup to "รับแล้ว", order to "สำเร็จ". Balance due: OV-13 first. No show (ไม่มารับ): needs a note, status to "ไม่มารับ". Cancel: closes

### OV-29 Invite staff

Dialog, OMS. Opened from: Staff list.

- **Shows:** Email and role
- **Controls:** Send (ส่งคำเชิญ): adds the person as waiting. Email already used: says so. Cancel: closes

### OV-30 Permission change

Confirmation, OMS. Opened from: Staff profile, Roles and permissions.

- **Shows:** What is gained and lost, and for how many people
- **Controls:** Confirm (ยืนยันการเปลี่ยน): saves. Cancel: closes

### OV-31 Photo viewer

Full screen, OMS. Opened from: Order details, Product detail, Create or edit product, Production details.

- **Shows:** Large photo and count
- **Controls:** Previous, next, arrow keys: change photo. Zoom: click or pinch. Close, Escape: returns focus to the photo

### OV-32 Choose option group

Popover, OMS. Opened from: Create or edit product.

- **Shows:** Search over option groups
- **Controls:** Group: adds it with every value ticked. Create new (สร้างกลุ่มใหม่): opens Option groups in a new tab; the list refreshes on return. Escape: closes

### OV-33 Edit customer

Side sheet, OMS. Opened from: Customer profile, OV-08.

- **Shows:** Contact, note, addresses
- **Controls:** Save (บันทึก): updates and closes. Same checks as OV-15. Cancel: closes, after OV-17 if changed

### OV-34 In use

Dialog, OMS. Opened from: Product list, Product categories, Option groups, Set list, Roles and permissions.

- **Shows:** Why it can't be removed, and where it is used
- **Controls:** Item: opens it in a new tab. Switch off instead (ปิดใช้งานแทน): hides it and closes. Close (ปิด): closes

### OV-35 Affects products

Confirmation, OMS. Opened from: Option groups.

- **Shows:** Products that will change
- **Controls:** Save for all (บันทึกทั้งหมด 12 สินค้า): saves. Cancel: returns to the form

### OV-36 Session ended

Dialog, OMS. Opened from: Any page, when the session ends.

- **Shows:** Asks for the password again
- **Controls:** Sign in (เข้าสู่ระบบ): continues where the person was, with typed data kept. Sign out: goes to the sign in page. It can't be dismissed: no close button, and Escape does nothing

### OV-41 Menu drawer

Drawer, left, storefront. Opened from: Header.

- **Shows:** Category links, occasions, account, tracking, contact
- **Controls:** Link: goes there and closes. Close, outside tap, Escape: closes

### OV-42 Search

Popover; full screen on phones, storefront. Opened from: Header.

- **Shows:** Recent searches, suggestions, products
- **Controls:** Suggestion or Enter: opens the listing with that text. Product: opens it. Clear recent (ล้างประวัติ). Close, Escape: closes. No match: offers popular searches

### OV-43 Filters

Bottom sheet, phone, storefront. Opened from: Product listing.

- **Shows:** Category, occasion, price, date
- **Controls:** Show (แสดง 24 รายการ): applies and closes. Clear (ล้าง): empties, stays open. Close: drops changes. At 0 results the button says "ไม่พบสินค้า" and is disabled

### OV-44 Sort

Dropdown; bottom sheet on phones, storefront. Opened from: Product listing.

- **Shows:** Popular, new, price up, price down
- **Controls:** Choice: applies and closes

### OV-45 Added to cart

Side sheet; bottom sheet on phones, storefront. Opened from: Product detail, Custom cake builder, Set detail.

- **Shows:** The item, its choices, the cart total
- **Controls:** View cart (ดูตะกร้า): opens the cart. Keep shopping (เลือกซื้อต่อ), Escape: closes, stays on the page

### OV-46 Photo viewer

Full screen, storefront. Opened from: Product detail, Set detail, Order details.

- **Shows:** Large photo and count
- **Controls:** Previous, next, swipe: change photo. Zoom: click or pinch. Close, Escape: returns

### OV-47 Set item

Side sheet; full height on phones, storefront. Opened from: Set detail.

- **Shows:** Swap choices, or the item's questions
- **Controls:** Use this (ใช้ตัวเลือกนี้): checks answers, updates the row and price, closes. Close: drops changes

### OV-48 Builder summary

Bottom sheet, storefront. Opened from: Custom cake builder.

- **Shows:** Choices so far and price lines
- **Controls:** Edit (แก้ไข): goes to that step. Close: returns

### OV-49 Continue draft

Dialog, storefront. Opened from: Home.

- **Shows:** Drawing and date of the saved draft
- **Controls:** Continue (ออกแบบต่อ): opens the last step. Start new (เริ่มใหม่): clears the draft. Close: stays on the page

### OV-50 Start over

Confirmation, storefront. Opened from: Custom cake builder.

- **Shows:** Says every choice will be cleared
- **Controls:** Clear (ล้างทั้งหมด): step 1, empty. Keep (เก็บไว้): closes; this is the default

### OV-51 Address

Side sheet; full height on phones, storefront. Opened from: Saved addresses.

- **Shows:** Name, phone, address, postcode, default
- **Controls:** Save (บันทึก): adds or updates and closes. Outside the area: saves with a note. All fields but the label are required. Cancel: closes, after OV-17 if changed

### OV-52 Cancel order

Confirmation, destructive, storefront. Opened from: Order details.

- **Shows:** Order number, and how money is returned if paid
- **Controls:** Cancel order (ยกเลิกออเดอร์): needs a reason from a list; status to "ยกเลิก". Keep order (เก็บออเดอร์ไว้): closes; this is the default. If production started meanwhile: says so and offers contact

### OV-53 Delete address

Confirmation, destructive, storefront. Opened from: Saved addresses.

- **Shows:** The address
- **Controls:** Delete (ลบที่อยู่): deletes. Cancel: closes. Deleting the default makes the next one default

### OV-54 Account menu

Dropdown, storefront. Opened from: Header.

- **Shows:** Profile, orders, addresses, sign out
- **Controls:** Link: opens it. Sign out: signs out, goes home, keeps the cart. Escape, outside click: closes

OV-31 and OV-46 are the same viewer. They have two numbers because they belong to different apps.

## Primitives

| Primitive | Trigger | Does | Looks | Waiting or failing | Disabled |
|---|---|---|---|---|---|
| Button | Click, Enter, Space | Runs its action once; repeat clicks are ignored while working | Darker on hover and press | Progress replaces the icon; width stays | Only when the action is impossible, with a reason nearby |
| Input, Textarea | Type, paste | Holds the text | 2px outline on focus | Checked on leaving | Gray fill |
| Select | Click, arrow keys, first letter | Opens a list; a choice closes it | Chosen item has a check | None | Can't open |
| Checkbox | Click, Space; the label works too | On or off; the heading box can be partly on | Check mark | None | Keeps its value |
| Radio | Click, arrow keys | Chooses one | Filled dot | None | Skipped by arrow keys |
| Switch | Click, Space | Applies at once, with no save button | Moves, and the word changes | Goes back on failure | Reason nearby |
| Tabs | Click, arrow keys | Shows that panel | Line under the current tab | Panel skeleton | Skipped |
| Tooltip | Hover for 500ms, or focus | Shows a short name | None | None | Never holds needed information |
| Popover, DropdownMenu | Click, Enter; Escape closes | Opens by its button | Focus moves in, then back | None | Disabled items stay readable |
| Dialog, AlertDialog | Opened by an action | Locks the page behind | Focus on the first field; on the safe choice for deletes | Main button shows progress | Outside click closes a Dialog without changes, never an AlertDialog |
| Sheet | Opened by an action; swipe down on phones | Same as Dialog | Same as Dialog | Skeleton | Same as Dialog |
| Calendar | Click; arrows by day, Page Up and Down by month | Chooses a day | Today is outlined, chosen is solid | None | Says why in the day's spoken label and in text |
| Pagination | Click | Shows that page | Current page is marked | Table dims | Previous and next at the ends |
| Avatar, Badge, Breadcrumb, Card, Collapsible, Combobox, Field, InputGroup, Label, Separator, Skeleton, Spinner, Table | – | Display, or covered by the component that uses them | – | – | – |

## Components

Confirmation numbers refer to [Overlays](#overlays).

### PageHeader

- **Trigger:** Click on back, breadcrumb or an action
- **Action:** Goes up a level, or runs the action
- **Navigation:** Parent page, or as the action says
- **State change:** Actions over the width limit fold into a menu
- **Success:** Set by the action
- **Error:** Set by the action
- **Loading:** Title skeleton while the record loads
- **Empty:** Not applicable
- **Disabled:** An action that can't run shows why
- **Validation:** None
- **Confirmation:** Set by the action

### SectionHeader

- **Trigger:** Click its link
- **Action:** Opens the full list
- **Navigation:** As labeled
- **State change:** None
- **Success:** None
- **Error:** None
- **Loading:** None
- **Empty:** Left out with its section
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### CardBody

- **Trigger:** Click the heading, where it folds
- **Action:** Folds or opens
- **Navigation:** None
- **State change:** Arrow turns; errors inside show as a count
- **Success:** None
- **Error:** Opens by itself if an error is inside
- **Loading:** Skeleton
- **Empty:** Message inside
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### SearchInput

- **Trigger:** Type; Enter; clear button; Escape
- **Action:** Sends the text after 300ms, or at once on Enter
- **Navigation:** None; the address changes
- **State change:** Clear button appears when there is text
- **Success:** Result count announced
- **Error:** The list shows the error; the text stays
- **Loading:** Small spinner in the field
- **Empty:** "ไม่พบ" with the text repeated
- **Disabled:** Never
- **Validation:** Spaces at the ends are ignored
- **Confirmation:** None

### FilterBar

- **Trigger:** Change a filter; "ล้างทั้งหมด"; filter button on phones
- **Action:** Filters the list; phones apply on "แสดงผล"
- **Navigation:** None; the address changes
- **State change:** Chips and count update; page returns to 1
- **Success:** Result count announced
- **Error:** Filters stay, the list offers retry
- **Loading:** Filters stay usable
- **Empty:** The list explains which filter to remove
- **Disabled:** Options with no results
- **Validation:** None
- **Confirmation:** None

### FilterChip

- **Trigger:** Click; Enter or Space; × on removable chips
- **Action:** Switches the filter, or removes it
- **Navigation:** None
- **State change:** Tint, edge and check when on
- **Success:** Result count announced
- **Error:** Goes back to its last state
- **Loading:** The list dims
- **Empty:** Hidden when nothing is active
- **Disabled:** Options with no results
- **Validation:** None
- **Confirmation:** None

### DataTable

- **Trigger:** Click a row, heading, page or checkbox; Enter on a row
- **Action:** Opens, sorts, pages or selects
- **Navigation:** Row opens its record
- **State change:** Sort arrow, selected rows, current page
- **Success:** None
- **Error:** `ErrorState` in the table with retry
- **Loading:** First load: 10 skeleton rows. Later: rows dim
- **Empty:** First use and no match have different messages
- **Disabled:** Previous on the first page, next on the last
- **Validation:** None
- **Confirmation:** Bulk actions only

### FormTable

- **Trigger:** Type in a cell; Tab moves on; switch
- **Action:** Updates that row
- **Navigation:** None
- **State change:** Changed rows are marked until saved
- **Success:** Saved with the form
- **Error:** Message in the cell; the row is tinted
- **Loading:** Skeleton rows
- **Empty:** "ยังไม่มีรายการ"
- **Disabled:** Cells of a row that is off
- **Validation:** Per cell, on leaving it
- **Confirmation:** Set by the page

### FormField

- **Trigger:** Leave the field; submit
- **Action:** Checks the value
- **Navigation:** None
- **State change:** Help text gives way to the error
- **Success:** Error disappears when fixed
- **Error:** Icon and message under the field
- **Loading:** None
- **Empty:** Optional fields say "(ไม่บังคับ)"
- **Disabled:** Reason replaces the help text
- **Validation:** Required, format and length as listed
- **Confirmation:** None

### Autocomplete

- **Trigger:** Type; arrow keys; Enter; click; ×
- **Action:** Shows matches, then selects
- **Navigation:** None
- **State change:** Chosen value or chips; list closes when one answer is allowed
- **Success:** None
- **Error:** "โหลดไม่สำเร็จ" with retry in the list
- **Loading:** "กำลังโหลด…" in the list
- **Empty:** "ไม่พบ", with a create link where allowed
- **Disabled:** Options already chosen, or not allowed
- **Validation:** Must be chosen from the list
- **Confirmation:** None

### DateRangePicker

- **Trigger:** Click; arrow keys; preset
- **Action:** Opens a calendar; start, then end
- **Navigation:** None; the address changes
- **State change:** Range is tinted, ends are solid
- **Success:** The button shows the range
- **Error:** "วันสิ้นสุดต้องไม่ก่อนวันเริ่ม"
- **Loading:** None
- **Empty:** Shows "ทุกวัน"
- **Disabled:** Days outside the allowed range
- **Validation:** End not before start
- **Confirmation:** None

### ImageUpload

- **Trigger:** Click, drop, camera; Space and arrows to reorder
- **Action:** Adds, previews, replaces, removes or reorders
- **Navigation:** None
- **State change:** Tiles appear at once as previews
- **Success:** Progress ends; tile is solid
- **Error:** Tile keeps a retry and the reason
- **Loading:** Progress on each tile
- **Empty:** Dashed area says what to add
- **Disabled:** While sending, or when full; full hides the add tile
- **Validation:** Type, size and count; wrong files are named
- **Confirmation:** None; remove has undo

### ImageGallery

- **Trigger:** Click, swipe, arrow keys, pinch
- **Action:** Changes or enlarges the photo
- **Navigation:** None
- **State change:** "2 จาก 5"; current thumbnail has an edge
- **Success:** None
- **Error:** Category fallback in place of a broken photo
- **Loading:** Skeleton of the same shape
- **Empty:** Category fallback
- **Disabled:** Previous and next with one photo are hidden
- **Validation:** None
- **Confirmation:** None

### PriceSummary

- **Trigger:** Click the total on phones; discount code
- **Action:** Opens the lines; applies a code
- **Navigation:** None
- **State change:** New lines appear
- **Success:** Total announced
- **Error:** Reason under the code field
- **Loading:** "กำลังคำนวณ…", the old total stays
- **Empty:** Not shown
- **Disabled:** Code button until something is typed
- **Validation:** Code must be active and fit the cart
- **Confirmation:** None

### Timeline

- **Trigger:** Click an entry with a link
- **Action:** Opens the related record
- **Navigation:** As linked
- **State change:** Long history folds after 5 entries; "ดูทั้งหมด" opens it
- **Success:** None
- **Error:** Retry in place
- **Loading:** 3 skeleton rows
- **Empty:** "ยังไม่มีประวัติ"
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### Stepper

- **Trigger:** Click a step
- **Action:** Goes to it
- **Navigation:** Same page, that step
- **State change:** Done, current, next, error marks
- **Success:** None
- **Error:** A step with a problem has an icon and "ต้องแก้ไข"
- **Loading:** None
- **Empty:** Not applicable
- **Disabled:** Steps after the next one
- **Validation:** The steps before must be complete
- **Confirmation:** None

### QuantityStepper

- **Trigger:** Click; hold to repeat; type; arrow keys
- **Action:** Changes the number
- **Navigation:** None
- **State change:** Number and linked totals change at once
- **Success:** Total announced
- **Error:** Goes back to the last good number, with the reason
- **Loading:** Locked for a moment in the cart
- **Empty:** Not applicable
- **Disabled:** Minus at the minimum, plus at the maximum
- **Validation:** Whole number in range; out of range moves to the nearest limit with a note
- **Confirmation:** None; removing is a separate button

### EmptyState

- **Trigger:** Click its action
- **Action:** Starts the first task, or clears filters
- **Navigation:** As labeled
- **State change:** None
- **Success:** None
- **Error:** Not applicable
- **Loading:** Not applicable
- **Empty:** This is the empty state
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### ErrorState

- **Trigger:** Click "ลองอีกครั้ง"
- **Action:** Loads again
- **Navigation:** None
- **State change:** Content replaces it on success
- **Success:** Focus moves to the content
- **Error:** After 3 tries adds who to contact
- **Loading:** Button shows progress
- **Empty:** Not applicable
- **Disabled:** While retrying
- **Validation:** None
- **Confirmation:** None

### ConfirmDialog

- **Trigger:** Click confirm or cancel; Escape cancels
- **Action:** Runs or drops the action
- **Navigation:** As the action says
- **State change:** Page behind is dimmed and locked
- **Success:** Closes, then toast
- **Error:** Stays open with the reason
- **Loading:** Confirm shows progress; cancel locks
- **Empty:** Not applicable
- **Disabled:** Confirm, until a required reason is given
- **Validation:** Reason 1 to 500 characters when required
- **Confirmation:** This is the confirmation

### SideSheet

- **Trigger:** Click what opens it; close button; Escape; outside tap on phones
- **Action:** Opens or closes
- **Navigation:** None
- **State change:** Focus moves in, then returns to what opened it
- **Success:** Stays open or closes, as listed
- **Error:** `ErrorState` inside
- **Loading:** Skeleton inside; title says "กำลังโหลด"
- **Empty:** Message inside
- **Disabled:** None
- **Validation:** Set by its content
- **Confirmation:** OV-17 if something typed would be lost

### SortableList

- **Trigger:** Drag the handle; Space, arrows, Space; move buttons
- **Action:** Changes the order
- **Navigation:** None
- **State change:** Row lifts, a gap shows the new place
- **Success:** New position announced: "ย้ายไปลำดับ 2 จาก 5"
- **Error:** Goes back, with a message
- **Loading:** None
- **Empty:** Not shown
- **Disabled:** First row can't go up, last can't go down
- **Validation:** None
- **Confirmation:** None

### StickyActionBar

- **Trigger:** Click its button
- **Action:** Same as the page's main button
- **Navigation:** As that button
- **State change:** Shows the live total; hides while the keyboard is open
- **Success:** As that button
- **Error:** As that button
- **Loading:** Button shows progress
- **Empty:** Hidden when there is nothing to act on
- **Disabled:** As that button
- **Validation:** As that button
- **Confirmation:** As that button

### ProductOptionGroup

- **Trigger:** Click an answer; arrow keys; Space for several
- **Action:** Selects, and clears the earlier answer when only one is allowed
- **Navigation:** None
- **State change:** Price, photo, stock and date follow
- **Success:** Price announced
- **Error:** Message by the question; focus moves there
- **Loading:** Skeleton answers
- **Empty:** Not shown without answers
- **Disabled:** Whole group while the product is off sale
- **Validation:** Required groups need an answer; several have a maximum
- **Confirmation:** None

### ProductOptionItem

- **Trigger:** Click; hover; focus
- **Action:** Selects this answer
- **Navigation:** None
- **State change:** Hover tint; selected edge, tint and check
- **Success:** None
- **Error:** None
- **Loading:** Skeleton
- **Empty:** Not applicable
- **Disabled:** Not available, with the reason in text
- **Validation:** None
- **Confirmation:** None

### ProductCard

- **Trigger:** Click anywhere; Enter; hover
- **Action:** Opens the product
- **Navigation:** [Product detail](./05-ecommerce-ui-specification.md#product-detail) or [Set detail](./05-ecommerce-ui-specification.md#set-detail)
- **State change:** Small shadow on hover
- **Success:** None
- **Error:** Photo fallback
- **Loading:** Skeleton card
- **Empty:** Not applicable
- **Disabled:** Never; sold out cards still open
- **Validation:** None
- **Confirmation:** None

### ProductGrid

- **Trigger:** Click "ดูเพิ่มเติม"; row arrows
- **Action:** Adds more, or scrolls
- **Navigation:** None
- **State change:** New cards join; focus on the first new one
- **Success:** Count announced
- **Error:** Retry under the cards already shown
- **Loading:** 8 skeleton cards
- **Empty:** Which filter to remove, and a custom cake link
- **Disabled:** Arrows at each end
- **Validation:** None
- **Confirmation:** None

### ProductAddonSelector

- **Trigger:** Click - or +
- **Action:** Changes the amount of that extra
- **Navigation:** None
- **State change:** Row tints above 0; price follows
- **Success:** Price announced
- **Error:** Goes back, with the reason
- **Loading:** Skeleton rows
- **Empty:** Section is left out
- **Disabled:** At the maximum, or sold out with the reason
- **Validation:** 0 to the maximum
- **Confirmation:** None

### CakeMessageInput

- **Trigger:** Type; paste
- **Action:** Updates the text and the drawing
- **Navigation:** None
- **State change:** Count follows; Thai marks don't count as letters
- **Success:** None
- **Error:** "ยาวเกินไป 3 ตัวอักษร"; text is kept
- **Loading:** None
- **Empty:** Placeholder shows an example
- **Disabled:** When the size has no room for a message, with the reason
- **Validation:** Within the limit; emoji and symbols that can't be piped are named
- **Confirmation:** None

### CakePreview

- **Trigger:** None; follows the answers
- **Action:** Redraws
- **Navigation:** None
- **State change:** Changes size, color and words
- **Success:** None
- **Error:** Shows the default cake
- **Loading:** Keeps its size
- **Empty:** Default cake
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### CustomizationSummary

- **Trigger:** Click "แก้ไข"
- **Action:** Goes to that question
- **Navigation:** The step or the option
- **State change:** Dense version opens on tap
- **Success:** None
- **Error:** Missing answers are marked "ยังไม่ได้เลือก"
- **Loading:** Skeleton rows
- **Empty:** Left out when nothing was customized
- **Disabled:** No edit in finished orders
- **Validation:** None
- **Confirmation:** None

### OrderItemCard

- **Trigger:** Click the name, edit, remove or quantity
- **Action:** Opens, edits, removes or changes the amount
- **Navigation:** The product or builder
- **State change:** Removed cards fold away
- **Success:** Toast with undo
- **Error:** Marked "หมด" or "ราคาเปลี่ยน", with what to do
- **Loading:** Amount locks
- **Empty:** Not applicable
- **Disabled:** No controls in finished orders
- **Validation:** Quantity in range
- **Confirmation:** None; undo for 5 seconds

### OrderSummary

- **Trigger:** Click to fold or open, on phones
- **Action:** Shows or hides the items
- **Navigation:** None
- **State change:** Arrow turns
- **Success:** Total announced when it changes
- **Error:** Retry in place
- **Loading:** Skeleton lines
- **Empty:** Not shown
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### OrderCard

- **Trigger:** Click; Enter
- **Action:** Opens the order
- **Navigation:** Order details
- **State change:** Hover tint
- **Success:** None
- **Error:** None
- **Loading:** Skeleton card
- **Empty:** Not applicable
- **Disabled:** Never
- **Validation:** None
- **Confirmation:** None

### OrderTable

- **Trigger:** As `DataTable`
- **Action:** As `DataTable`
- **Navigation:** Order details
- **State change:** As `DataTable`
- **Success:** As `DataTable`
- **Error:** As `DataTable`
- **Loading:** As `DataTable`
- **Empty:** As the page says
- **Disabled:** As `DataTable`
- **Validation:** None
- **Confirmation:** Bulk actions only

### PaymentHistory

- **Trigger:** Click "ตรวจสลิป", or a proof
- **Action:** Opens the review, or the picture
- **Navigation:** None
- **State change:** New entries join at the top
- **Success:** Toast
- **Error:** Retry in place
- **Loading:** Skeleton rows
- **Empty:** Amount due and how to pay
- **Disabled:** Review is hidden once decided
- **Validation:** None
- **Confirmation:** Refund and reject need a reason

### CustomerInfoCard

- **Trigger:** Click name, call or copy
- **Action:** Opens, calls or copies
- **Navigation:** Customer profile, or phone app
- **State change:** "คัดลอกแล้ว" for 2 seconds
- **Success:** None
- **Error:** "คัดลอกไม่สำเร็จ" and the text is selected
- **Loading:** Skeleton
- **Empty:** "ลูกค้าทั่วไป" for guests
- **Disabled:** Name is plain text for guests
- **Validation:** None
- **Confirmation:** None

### FulfillmentPicker

- **Trigger:** Click method, day, slot; arrow keys in the calendar
- **Action:** Sets how and when
- **Navigation:** None
- **State change:** Slots follow the day; the fee follows the method
- **Success:** Chosen date repeated in words
- **Error:** "เวลานี้เพิ่งเต็ม เลือกเวลาอื่น"; the day is kept
- **Loading:** Slots show skeletons
- **Empty:** "ไม่มีรอบในวันนี้" with the next open day
- **Disabled:** Full, closed and too early days, each with its reason
- **Validation:** Method, day and slot are required
- **Confirmation:** None

### DeliveryCard

- **Trigger:** Click; next action; driver
- **Action:** Opens, or moves the status on
- **Navigation:** Delivery details
- **State change:** Badge and button change
- **Success:** Undo for 5 seconds where nothing was collected
- **Error:** Goes back, with the reason
- **Loading:** Button shows progress
- **Empty:** Not applicable
- **Disabled:** Not ready: "ยังผลิตไม่เสร็จ"
- **Validation:** Driver needed to send out
- **Confirmation:** Handing over and delivered

### FulfillmentSchedule

- **Trigger:** Click type, day or slot heading
- **Action:** Filters, moves day, folds a slot
- **Navigation:** None
- **State change:** Counts update
- **Success:** None
- **Error:** Retry above the schedule
- **Loading:** Skeleton per slot
- **Empty:** "ไม่มีรายการส่งหรือรับในวันนี้"
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### InventoryTable

- **Trigger:** As `DataTable`; click a row
- **Action:** Opens the stock sheet
- **Navigation:** None
- **State change:** Row stays highlighted
- **Success:** Number flashes once after a change
- **Error:** As `DataTable`
- **Loading:** As `DataTable`
- **Empty:** As the page says
- **Disabled:** As `DataTable`
- **Validation:** None
- **Confirmation:** None

### StockMovementList

- **Trigger:** Click an order number; "ดูเพิ่มเติม"
- **Action:** Opens the order, or adds older entries
- **Navigation:** Order details
- **State change:** New entries join at the top
- **Success:** None
- **Error:** Retry in place
- **Loading:** Skeleton rows
- **Empty:** "ยังไม่มีความเคลื่อนไหว"
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### StockAdjustForm

- **Trigger:** Choose a type; type an amount; save
- **Action:** Receives, writes off or recounts
- **Navigation:** None
- **State change:** Shows "24 เป็น 25" before saving
- **Success:** Toast; number and history update; form clears
- **Error:** "สต็อกเปลี่ยนระหว่างแก้ไข ตอนนี้มี 22"; asks to check again
- **Loading:** Save shows progress
- **Empty:** Not applicable
- **Disabled:** Save, until an amount is typed
- **Validation:** Whole number, or the unit's decimals. Result can't be under 0. Damaged and count need a note
- **Confirmation:** OV-18 when a count differs by more than half

### ProductionBoard

- **Trigger:** Drag a card; stage menu; stage tab
- **Action:** Moves a job
- **Navigation:** None
- **State change:** Counts and columns update at once
- **Success:** Undo for 5 seconds; move announced
- **Error:** Card goes back, with the reason
- **Loading:** 3 skeleton cards per stage
- **Empty:** "วันนี้ไม่มีงานผลิต" with the next busy day
- **Disabled:** For roles that can only view
- **Validation:** None
- **Confirmation:** Only when steps are unfinished

### ProductionCard

- **Trigger:** Click; menu; people
- **Action:** Opens, moves or assigns
- **Navigation:** Opens OV-21
- **State change:** Late edge and icon; blocked mark
- **Success:** As the board
- **Error:** As the board
- **Loading:** Skeleton card
- **Empty:** Not applicable
- **Disabled:** Dragging for view only roles
- **Validation:** None
- **Confirmation:** As the board

### ProductionCalendar

- **Trigger:** Click a day; arrow keys; month buttons
- **Action:** Opens the day, or moves
- **Navigation:** None
- **State change:** Chosen day has a 2px edge
- **Success:** None
- **Error:** Retry above the calendar
- **Loading:** Skeleton cells
- **Empty:** Days show "0 / 12"
- **Disabled:** None; past days can be viewed
- **Validation:** None
- **Confirmation:** None

### ProductionTaskList

- **Trigger:** Click a checkbox; Space
- **Action:** Marks a step
- **Navigation:** None
- **State change:** Ticks at once; count updates
- **Success:** Last step asks to move the job on
- **Error:** "ยังไม่บันทึก" with retry
- **Loading:** Skeleton rows
- **Empty:** "ไม่มีขั้นตอน"
- **Disabled:** View only roles
- **Validation:** None
- **Confirmation:** None

### StaffAssignment

- **Trigger:** Click the avatars; choose people
- **Action:** Adds or removes people at once
- **Navigation:** None
- **State change:** Avatars update
- **Success:** Saved tick
- **Error:** Goes back, with the reason
- **Loading:** Loads show skeletons
- **Empty:** "ยังไม่มีผู้รับผิดชอบ"
- **Disabled:** People whose access is off
- **Validation:** None
- **Confirmation:** None

### StatCard

- **Trigger:** Click; Enter
- **Action:** Opens the matching list
- **Navigation:** As linked
- **State change:** Hover tint
- **Success:** None
- **Error:** "โหลดไม่สำเร็จ" with retry
- **Loading:** Skeleton number
- **Empty:** "–" and "ยังไม่มีข้อมูล"
- **Disabled:** No link when there is nothing behind it
- **Validation:** None
- **Confirmation:** None

### ChartCard

- **Trigger:** Hover, tap, arrow keys; chart or table switch
- **Action:** Shows values, or the table
- **Navigation:** None
- **State change:** Label by the point
- **Success:** None
- **Error:** Retry in the card
- **Loading:** Skeleton of the same height
- **Empty:** "ไม่มีข้อมูลในช่วงนี้"
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### AppSidebar

- **Trigger:** Click; arrow keys; Ctrl/Cmd + B
- **Action:** Goes to an area, or changes width
- **Navigation:** The chosen area
- **State change:** Current item is marked
- **Success:** None
- **Error:** Menu stays if a page fails
- **Loading:** Counts appear when ready
- **Empty:** Not applicable
- **Disabled:** Areas not allowed are left out
- **Validation:** None
- **Confirmation:** OV-17 if a form has changes

### AppTopBar

- **Trigger:** Click, type
- **Action:** Search, alerts, create
- **Navigation:** As listed under Shell
- **State change:** Counts update
- **Success:** None
- **Error:** Search shows its own error
- **Loading:** Search shows its own progress
- **Empty:** "ไม่มีการแจ้งเตือน"
- **Disabled:** Create is left out without permission
- **Validation:** None
- **Confirmation:** OV-17 if a form has changes

### StoreHeader

- **Trigger:** Click, type
- **Action:** Navigation, search, account, cart
- **Navigation:** As listed under Shell
- **State change:** Hides going down on phones, returns going up
- **Success:** Cart count announced
- **Error:** Cart count stays at its last value
- **Loading:** Count appears when ready
- **Empty:** Cart has no number at 0
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### StoreFooter

- **Trigger:** Click
- **Action:** Opens links; folds on phones
- **Navigation:** As listed under Shell
- **State change:** Arrow turns
- **Success:** None
- **Error:** None
- **Loading:** None
- **Empty:** None
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### AccountNav

- **Trigger:** Click; arrow keys
- **Action:** Opens an account page
- **Navigation:** The chosen page
- **State change:** Current one is marked
- **Success:** None
- **Error:** None
- **Loading:** None
- **Empty:** None
- **Disabled:** None
- **Validation:** None
- **Confirmation:** None

### Components that only display

These have no behavior of their own.

| Component | Why |
|---|---|
| PriceDisplay | Text. Announced only when a price on the same page changes |
| StatusBadge | Text with an icon. The button beside it changes status, never the badge |
| CategoryLabel | Text with a swatch. On Product detail it sits inside a link |
| ProductImage | Picture. The card or gallery around it handles clicks |
| StockLevelIndicator | Bar with a number |
| LoadingState | Shown while the app starts. After 8 seconds it adds "ใช้เวลานานกว่าปกติ" and a reload button |

## OMS pages, control by control

Column meanings: **Result** is the action and what changes. **Feedback** is what confirms it. **Rules** covers validation, confirmation, and when it is disabled or hidden. "–" means nothing beyond the general rules.

### OMS: OMS shell: on every page

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Skip link (ข้ามไปเนื้อหาหลัก) | Tab, then Enter | Focus jumps to the main content | Same page | Focus outline on the page title | Visible only on focus |
| Sidebar item | Click | Opens that area; the item becomes current | [Dashboard](./04-oms-ui-specification.md#dashboard), [Order list](./04-oms-ui-specification.md#order-list), [Customer list](./04-oms-ui-specification.md#customer-list), [Discount list](./04-oms-ui-specification.md#discount-list), [Product list](./04-oms-ui-specification.md#product-list), [Set list](./04-oms-ui-specification.md#set-list), [Option groups](./04-oms-ui-specification.md#option-groups), [Product categories](./04-oms-ui-specification.md#product-categories), [Product tags](./04-oms-ui-specification.md#product-tags), [Inventory overview](./04-oms-ui-specification.md#inventory-overview), [Production board](./04-oms-ui-specification.md#production-board), [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule), [Staff list](./04-oms-ui-specification.md#staff-list), [Sales report](./04-oms-ui-specification.md#sales-report), [Store profile](./04-oms-ui-specification.md#store-profile) | Skeleton in the page layout | Items a role can't use are left out, not disabled. Unsaved form: OV-17 first |
| Sidebar logo | Click | Goes to the start page | [Dashboard](./04-oms-ui-specification.md#dashboard) | Same as a sidebar item | Same as a sidebar item |
| Menu button (menu) | Click, or Ctrl/Cmd + B | Desktop and tablet: switches between open and icons. Phone: opens OV-01 | Same page | Width animates for 200ms | The choice is remembered on this device |
| Global search | Type 2 letters or more | Shows OV-04 with orders, customers and products | Same page | "กำลังค้นหา…" in the list | Waits 300ms after typing. Under 2 letters nothing is sent |
| Alerts (alerts) | Click | Opens OV-03 | Same page | The count clears for items seen | With no alerts the list says "ไม่มีการแจ้งเตือน" |
| Create order (สร้างออเดอร์) | Click | Starts an empty order | [Create order](./04-oms-ui-specification.md#create-order) | – | Hidden for roles that can't create orders |
| Account menu | Click | Opens OV-02 | Same page, [Display preferences](./04-oms-ui-specification.md#display-preferences) or [Sign in](./04-oms-ui-specification.md#sign-in) | Menu opens beside the button | – |
| Breadcrumb link, Back | Click | Goes up one level and restores that list's filters and position | Parent page | – | Unsaved form: OV-17 first |

### OMS: Any list

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| View tab | Click, or arrow keys | Shows that saved view; page returns to 1 | Same page; the address changes | Rows dim, then replace | One tab is always selected |
| Search | Type | Filters rows after 300ms; page returns to 1 | Same page; the address changes | Result count is announced | Escape or the clear button empties it |
| Filter | Select | Adds a chip and filters rows; page returns to 1 | Same page; the address changes | Rows dim, then replace | Phone: filters wait in OV-05 until "แสดงผล" |
| Date | Click | Opens OV-06 | Same page | The button shows the chosen range | End can't be before start |
| Chip remove (×) | Click | Removes that filter | Same page | Focus moves to the next chip | – |
| Clear all (ล้างทั้งหมด) | Click | Removes every filter and the search text; keeps the view tab | Same page | Focus moves to the search field | Shown only when something is active |
| Column heading | Click | Sorts up, then down, then back to the default | Same page; the address changes | Arrow icon and spoken direction | Only on columns that can sort |
| Row | Click, or Enter | Opens the record | Its details page or sheet | Row highlights | Clicking a control inside the row doesn't open it |
| Row menu (...) | Click | Opens OV-07 | Same page | – | Actions the role can't use are left out |
| Row checkbox | Click, or Space | Selects the row; the filter row becomes the bulk action bar | Same page | "เลือก 3 รายการ" | The heading box selects this page only. Changing page clears the selection |
| Bulk action | Click | Applies to selected rows | Same page | Toast with the count. If some fail: "สำเร็จ 8 ไม่สำเร็จ 2" with a list | Always OV-18 first, naming the count |
| Rows per page | Select | Changes the count; page returns to 1 | Same page | Rows dim, then replace | Remembered on this device |
| Page number, previous, next | Click | Shows that page and scrolls the table to the top | Same page; the address changes | Rows dim, then replace | Previous is disabled on the first page, next on the last |
| Load more (phone) | Click | Adds the next rows under the current ones | Same page | Spinner in the button | Disappears at the end, with "ครบแล้ว" |
| Retry (ลองอีกครั้ง) | Click | Loads again with the same filters | Same page | Button shows progress | Shown only after a failure |

### OMS: Any form

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Field | Leave the field | Checks that field only | Same page | Error under the field, or nothing | After the first error it rechecks while typing |
| Section heading | Click | Folds or opens the section | Same page | Arrow turns; a folded section with an error shows the count | Phones only, and long forms |
| Save (บันทึก) | Click | Checks every field, then saves | The record, unless the page says otherwise | Button shows progress and locks. Then toast "บันทึกแล้ว" | Errors: focus moves to the first one and a list appears on top. Never disabled just because something is missing |
| Cancel (ยกเลิก) | Click | Leaves without saving | Where the person came from | – | OV-17 if anything changed |
| Leave by any link | Click | Stops and asks | Same page until answered | OV-17 | Only when something changed |

### OMS: Dashboard

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Needs attention item | Click | Opens the list already filtered | [Order list](./04-oms-ui-specification.md#order-list), [Production board](./04-oms-ui-specification.md#production-board), [Inventory overview](./04-oms-ui-specification.md#inventory-overview) | – | An item with nothing waiting is hidden |
| Key figure | Click | Opens the matching list or report | [Order list](./04-oms-ui-specification.md#order-list), [Sales report](./04-oms-ui-specification.md#sales-report), [Production board](./04-oms-ui-specification.md#production-board), [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule) | – | – |
| Sales range (7 วัน) | Select | Redraws the sales chart only | Same page | Chart skeleton | 7, 30 or 90 days |
| Chart point | Hover, tap or arrow keys | Shows the date and amount | Same page | Small label by the point | – |
| Delivery row | Click | Opens that stop | [Delivery details](./04-oms-ui-specification.md#delivery-details) | – | – |
| See all (ดูทั้งหมด) | Click | Opens today's schedule | [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule) | – | – |
| Status bar or stage bar | Click | Opens the list for that status or stage | [Order list](./04-oms-ui-specification.md#order-list), [Production board](./04-oms-ui-specification.md#production-board) | – | – |

### OMS: Order list

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Row | Click, or Enter | Opens the order | [Order details](./04-oms-ui-specification.md#order-details) | – | – |
| Create order (สร้างออเดอร์) | Click | Starts an empty order | [Create order](./04-oms-ui-specification.md#create-order) | – | – |
| Row menu: next step | Click | Same as the main button on the order | Same page | The badge changes; undo for 5 seconds | Same rules as Order details |
| Row menu: print (พิมพ์) | Click | Opens the print view | Print view, new tab | – | – |
| Bulk: print kitchen cards | Click | Opens one print view for all | Print view, new tab | – | At most 50 at a time |

### OMS: Order details

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Main button: accept order (ยืนยันออเดอร์) | Click | Status to "ยืนยันแล้ว" | Same page | Badge, history and main button change; undo for 5 seconds | Shown while waiting for payment. If nothing is paid, OV-18 asks to accept without payment |
| Main button: start production (เริ่มผลิต) | Click | Status to "กำลังผลิต"; jobs appear on the board | Same page | Toast with "ดูบอร์ด" and undo for 5 seconds | Blocked if a required choice is missing; the item is marked |
| Main button: mark ready (พร้อมส่ง, พร้อมรับ) | Click | Status to "พร้อมส่งหรือรับ" | Same page | Toast; undo for 5 seconds | If jobs are unfinished, OV-18 lists them |
| Main button: send out (ออกส่ง) | Click | Status to "กำลังจัดส่ง" | Same page | Toast; undo for 5 seconds | Delivery only. Needs a driver; otherwise focus moves to the driver field |
| Main button: complete (ปิดออเดอร์) | Click | Status to "สำเร็จ"; the main button disappears | Same page | Toast | If a balance is due, OV-18 shows the amount and offers OV-13 |
| Print (พิมพ์) | Click | Menu: kitchen card or receipt | Print view, new tab | – | Kitchen card has no prices |
| More (...) | Click | Opens OV-08 | Same page | – | – |
| Item photo, reference photo | Click | Opens OV-31 | Same page | – | – |
| Product name | Click | Opens the product | [Product detail](./04-oms-ui-specification.md#product-detail) | – | – |
| Review slip (ตรวจสลิป) | Click | Opens OV-09 | Same page | – | Shown while a slip waits |
| Record payment (บันทึกรับเงิน) | Click | Opens OV-13 | Same page | – | Shown while a balance is due |
| Change date (เปลี่ยนวัน) | Click | Opens OV-10 | Same page | – | Until the order is sent out or collected |
| Open job (ดูงานผลิต) | Click | Opens the job | [Production details](./04-oms-ui-specification.md#production-details) | – | Shown once production starts |
| Open delivery (ดูการจัดส่ง) | Click | Opens the stop | [Delivery details](./04-oms-ui-specification.md#delivery-details) | – | Delivery orders, once ready |
| Customer name | Click | Opens the profile | [Customer profile](./04-oms-ui-specification.md#customer-profile) | – | Guests have no link |
| Call (โทร), copy (คัดลอก) | Click | Calls, or copies the number | Phone app, or same page | "คัดลอกแล้ว" for 2 seconds | – |
| Add note (เพิ่มบันทึก) | Type, then Enter or "บันทึก" | Adds to the history | Same page | Appears at once; "ยังไม่บันทึก" with retry on failure | 1 to 500 characters. Staff only |

### OMS: Create order

Also has everything in [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Find customer | Type name or phone | Suggests matches; choosing fills contact and addresses | Same page | "ไม่พบลูกค้า" with "เพิ่มลูกค้าใหม่" | Required |
| New customer (เพิ่มลูกค้าใหม่) | Click | Opens OV-15 | Same page | The new customer is selected | – |
| Add item (เพิ่มสินค้า) | Click | Opens OV-14 | Same page | – | At least 1 item is required |
| Edit item (แก้ไข) | Click | Opens OV-14 with the answers filled in | Same page | – | – |
| Remove item (ลบ) | Click | Removes it | Same page | Undo for 5 seconds | – |
| Quantity (- 1 +) | Click or type | Changes the amount and total | Same page | Total is announced | 1 to 99 |
| Delivery or pickup | Select | Shows or hides the address | Same page | – | Required |
| Date and slot | Click | Sets the due time | Same page | Full days show "เต็มแล้ว" | Required. A full day opens OV-16 |
| Payment choice | Select | Not yet, cash, transfer or PromptPay | Same page | Shows the matching fields | Required |
| Add discount (เพิ่มส่วนลด) | Click, then type | Applies a code or an amount with a reason | Same page | New total, or the reason it doesn't apply | Can't be more than the subtotal |
| Create order (สร้างออเดอร์) | Click | Saves the order | [Order details](./04-oms-ui-specification.md#order-details) | Toast with the order number | Same checks as Save. If the slot filled meanwhile, only the date section is marked |

### OMS: Customer list

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Row | Click, or Enter | Opens the profile | [Customer profile](./04-oms-ui-specification.md#customer-profile) | – | – |
| Add customer (เพิ่มลูกค้า) | Click | Opens OV-15 | [Customer profile](./04-oms-ui-specification.md#customer-profile) (after saving) | Toast | – |

### OMS: Customer profile

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Edit (แก้ไข) | Click | Opens OV-33 | Same page | – | – |
| Create order (สร้างออเดอร์) | Click | Starts an order with this customer filled in | [Create order](./04-oms-ui-specification.md#create-order) | – | – |
| Order row | Click | Opens the order | [Order details](./04-oms-ui-specification.md#order-details) | – | – |
| Call (โทร), copy (คัดลอก) | Click | Calls, or copies the number | Phone app, or same page | "คัดลอกแล้ว" | – |
| Add, edit or delete address | Click | Opens OV-33 at addresses | Same page | Toast | Delete asks OV-18 |
| Back | Click | Returns with filters kept | [Customer list](./04-oms-ui-specification.md#customer-list) | – | – |

### OMS: Discount list

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Row | Click, or Enter | Opens the form | [Create or edit discount](./04-oms-ui-specification.md#create-or-edit-discount) | – | – |
| Create discount (สร้างส่วนลด) | Click | Opens an empty form | [Create or edit discount](./04-oms-ui-specification.md#create-or-edit-discount) | – | – |
| Row menu: pause or resume | Click | Switches it off or on | Same page | Badge changes; undo for 5 seconds | Ended discounts can't resume; copy instead |
| Row menu: copy (ทำสำเนา) | Click | Opens the form filled in, without dates or code | [Create or edit discount](./04-oms-ui-specification.md#create-or-edit-discount) | – | – |
| Row menu: delete (ลบ) | Click | Deletes it | Same page | Toast | OV-18. Used discounts can only be paused |

### OMS: Create or edit discount

Also has everything in [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Type | Select | Percent, baht or free delivery; changes the amount field | Same page | Preview sentence updates | Required. Percent 1 to 100 |
| Applies to | Select | Everything, categories or products | Same page | Preview updates | At least one when not everything |
| Dates | Click | Opens OV-06 | Same page | Preview updates | Start is required; end is optional |
| Code | Type | Leaves it automatic, or asks for a code | Same page | "ใช้โค้ดนี้แล้ว" if taken | Letters and numbers, 3 to 20 |
| Save (บันทึก) | Click | Saves the discount | [Discount list](./04-oms-ui-specification.md#discount-list) | Toast | Warns if it overlaps another one |

### OMS: Product list

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Row | Click, or Enter | Opens the product | [Product detail](./04-oms-ui-specification.md#product-detail) | – | – |
| Create product (สร้างสินค้า) | Click | Opens an empty form | [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product) | – | – |
| On sale switch | Click | Puts it on or off sale at once | Same page | Undo for 5 seconds; goes back on failure | Can't go on sale without a price and a photo; the reason links to the form |
| Row menu: edit (แก้ไข) | Click | Opens the form | [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product) | – | – |
| Row menu: copy (ทำสำเนา) | Click | Opens the form filled in, off sale, named "สำเนา…" | [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product) | – | – |
| Row menu: delete (ลบ) | Click | Deletes it | Same page | Toast | OV-18. With open orders or in a set: OV-34 |

### OMS: Product detail

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Edit (แก้ไข) | Click | Opens the form | [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product) | – | – |
| View in shop (ดูหน้าร้าน) | Click | Opens the customer page | Storefront, new tab | – | Disabled while off sale: "เปิดขายก่อนจึงดูได้" |
| On sale switch | Click | Same as Product list | Same page | Undo for 5 seconds | Same as Product list |
| Photo | Click | Opens OV-31 | Same page | – | – |
| Adjust stock (ปรับสต็อก) | Click | Opens OV-19 for that variant | Same page | Number updates | – |
| Add missing part (เพิ่ม…) | Click | Opens the form at that section | [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product) | Focus on that section | – |
| Back | Click | Returns with filters kept | [Product list](./04-oms-ui-specification.md#product-list) | – | – |

### OMS: Create or edit product

Also has everything in [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Category type | Select | Shows the sections for that type (see below) | Same page | Sections appear or leave | Required, asked first. Changing it after entering options: OV-18 lists what will be lost |
| Name | Type | Fills the web address until that is edited by hand | Same page | – | Required, 1 to 120 |
| Web address | Type | Sets the link | Same page | "ใช้แล้ว" if taken | Required. Small letters, numbers and hyphens |
| Category, tags | Type or select | Adds it as a chip | Same page | "ไม่พบ" with a link to create | Category is required |
| Upload photo (อัปโหลดรูป) | Click, drop or camera | Adds photos; the first is the cover | Same page | Progress on each tile; failed tiles offer retry | JPEG, PNG or WebP; the size limit is shown. Needs 1 to go on sale |
| Photo: preview, replace, remove, move | Click, drag or move buttons | Opens OV-31, swaps, removes or reorders | Same page | Undo on remove | – |
| Add option group (เพิ่มกลุ่มตัวเลือก) | Click | Opens OV-32 | Same page | The group joins the list | The same group can't be added twice |
| Option value checkbox | Click | Includes or leaves out that answer; the variant table rebuilds | Same page | New rows are highlighted | At least 1 per group. Removing a value with stock: OV-18 |
| Option group: move, remove | Drag or buttons | Changes the order customers see, or removes it | Same page | Table rebuilds | Remove asks OV-18 if prices were entered |
| Use photos per option | Click | Shows a photo area for each value | Same page | – | – |
| Variant: price, before discount, stock, SKU | Type | Sets that row | Same page | Error in the cell | Price is required and above 0. Before discount must be higher than price. SKU must be unique |
| Fill all rows (ใช้กับทุกแถว) | Click | Copies the first row's price down | Same page | Undo for 5 seconds | – |
| Variant on sale switch | Click | Includes or leaves out that combination | Same page | Row dims | At least 1 must stay on |
| Add add-on (เพิ่มของเสริม) | Click | Adds a row with name, price and maximum | Same page | – | Name and price are required; price can be 0 |
| Lead time, allergens | Type or select | Sets when it can be ready and what it contains | Same page | – | Lead time starts from the category's default. Allergens: choose some, or "ไม่มี", before going on sale |
| Custom: builder step switch | Click | Includes or leaves out filling, decoration, message or photos | Same page | Preview updates | Size, flavor, cream and color always stay |
| Custom: servings and base price | Type | Sets them for each size | Same page | Preview updates | Required for each size |
| Custom: added price of an answer | Type | Adds to the price when chosen | Same page | Preview updates | 0 or more. 0 shows as "รวมในราคาแล้ว" |
| Custom: most decorations, message length | Type | Sets the limit, per size for the message | Same page | – | Whole numbers; message 1 to 60 |
| Custom: can't go together (ใช้ร่วมกันไม่ได้) | Select two answers | Adds a rule, so the second is disabled with a reason | Same page | Rule appears as a sentence with "ลบ" | Must leave at least one answer in each required step |
| Preview (ดูตัวอย่าง) | Click | Shows the options as customers see them | Same page, side panel | – | – |
| Save (บันทึก) | Click | Saves the product | [Product detail](./04-oms-ui-specification.md#product-detail) | Toast | With no photo or price it saves off sale, and says so |

### OMS: Product categories

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Create category (สร้างหมวดหมู่) | Click | Opens the existing short form | Same area, form page | – | Name is required and unique |
| Row | Click, or Enter | Opens the form | Same area, form page | – | – |
| Product count | Click | Shows those products | [Product list](./04-oms-ui-specification.md#product-list) | Filter chip is set | – |
| Status switch | Click | Shows or hides it in the shop | Same page | Undo for 5 seconds | – |
| Row menu: delete (ลบ) | Click | Deletes it | Same page | Toast | OV-18. In use: OV-34 |

### OMS: Product tags

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Create tag (สร้างแท็ก) | Click | Opens the existing short form | Same area, form page | – | Name is required and unique |
| Row | Click, or Enter | Opens the form | Same area, form page | – | – |
| Product count | Click | Shows those products | [Product list](./04-oms-ui-specification.md#product-list) | Filter chip is set | – |
| Status switch | Click | Shows or hides it in filters | Same page | Undo for 5 seconds | – |
| Row menu: delete (ลบ) | Click | Deletes it and takes it off products | Same page | Toast | OV-18 with the product count |

### OMS: Option groups

Also has everything in [Any list](#oms-any-list), [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Create group (สร้างกลุ่มตัวเลือก) | Click | Opens the existing form page | Same area, form page | – | – |
| Row | Click, or Enter | Opens the form | Same area, form page | – | – |
| Product count | Click | Shows the products using it | [Product list](./04-oms-ui-specification.md#product-list) | Filter chip is set | – |
| Display type | Select | Text or color; color adds a color field to each value | Same page | Preview updates | Required. Can't change while in use |
| Add value (เพิ่มตัวเลือก) | Click, or Enter in the last row | Adds an empty row and focuses it | Same page | Preview updates | Name is required and unique in the group |
| Value: move, remove | Drag or buttons | Reorders or removes | Same page | Preview updates | In use: OV-34 says which products |
| Save (บันทึก) | Click | Saves for every product using it | Same area, list | Toast | If products are affected: OV-35 first |
| Row menu: delete (ลบ) | Click | Deletes it | Same page | Toast | OV-18. In use: OV-34 |

### OMS: Set list

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Row | Click, or Enter | Opens the form | [Create or edit set](./04-oms-ui-specification.md#create-or-edit-set) | – | – |
| Create set (สร้างเซ็ต) | Click | Opens an empty form | [Create or edit set](./04-oms-ui-specification.md#create-or-edit-set) | – | – |
| Sold out warning | Click | Opens the form at that item | [Create or edit set](./04-oms-ui-specification.md#create-or-edit-set) | Focus on the item | – |
| On sale switch | Click | Same as Product list | Same page | Undo for 5 seconds | Needs 2 items, a price and a photo |
| Row menu: copy, delete | Click | Copies into a new form, or deletes | [Create or edit set](./04-oms-ui-specification.md#create-or-edit-set), or same page | Toast | Delete asks OV-18. Open orders: OV-34 |

### OMS: Create or edit set

Also has everything in [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Add item (เพิ่มสินค้า) | Type, then select | Adds the product as a row | Same page | Separate price total updates | At least 2 items. A set can't hold another set |
| Item: move, remove | Drag or buttons | Reorders or removes | Same page | Undo on remove | – |
| Item quantity (- 1 +) | Click or type | Sets how many | Same page | Total updates | 1 to 99 |
| Item rule | Select | Fixed (รวมในเซ็ต), swap (เปลี่ยนได้) or customize (ปรับแต่งได้) | Same page | Shows the matching fields | Required for each item |
| Swap choices | Type, then select | Adds products the customer may pick, each with an added price | Same page | – | Swap needs at least 1 choice. Added price 0 or more |
| Open options | Click | Ticks which of the product's questions the customer may answer | Same page | – | Customize needs at least 1. Questions left closed need a fixed answer |
| Set price | Type | Sets the price; shows the saving | Same page | "ประหยัด ฿150" | Required. If above the separate total: a warning, not a block |
| Save (บันทึก) | Click | Saves the set | [Set list](./04-oms-ui-specification.md#set-list) | Toast | – |

### OMS: Inventory overview

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Tab: products, ingredients | Click | Switches lists | [Ingredient list](./04-oms-ui-specification.md#ingredient-list), or same page | – | – |
| Figure: low, out, all | Click | Filters to that status | Same page | Chip is set | – |
| Row | Click, or Enter | Opens OV-19 | Same page | Row stays highlighted | Choosing another row swaps the sheet. Unsaved amount: OV-17 |
| See movements (ดูความเคลื่อนไหว) | Click | Opens the full history | [Stock movements](./04-oms-ui-specification.md#stock-movements) | – | – |
| Product name in the sheet | Click | Opens the product | [Product detail](./04-oms-ui-specification.md#product-detail) | – | – |

### OMS: Ingredient list

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Tab: products, ingredients | Click | Switches lists | [Inventory overview](./04-oms-ui-specification.md#inventory-overview), or same page | – | – |
| Add ingredient (เพิ่มวัตถุดิบ) | Click | Opens OV-20 | Same page | New row is highlighted | – |
| Row | Click, or Enter | Opens OV-19 | Same page | Row stays highlighted | – |
| Row menu: edit, switch off | Click | Opens OV-20, or hides it from lists | Same page | Toast | Switch off asks OV-18 |

### OMS: Stock movements

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Item name | Click | Opens OV-19 for that item | Same page | – | – |
| Order number | Click | Opens the order | [Order details](./04-oms-ui-specification.md#order-details) | – | Only on sales and returns |
| Back | Click | Returns to stock | [Inventory overview](./04-oms-ui-specification.md#inventory-overview) | – | – |

### OMS: Production board

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Tab: board, calendar, my tasks | Click | Switches view, keeping the date | [Production calendar](./04-oms-ui-specification.md#production-calendar), [My tasks](./04-oms-ui-specification.md#my-tasks), or same page | – | – |
| Previous, next, date | Click | Changes the day | Same page; the address changes | Skeleton cards | "วันนี้" appears when on another day |
| Staff filter, category filter | Select | Shows matching jobs | Same page | Counts update | – |
| Card | Click, or Enter | Opens OV-21, with a link to the full page | Same page, or [Production details](./04-oms-ui-specification.md#production-details) | – | – |
| Card: drag to a stage | Drag and drop | Moves the job | Same page | Moves at once; undo for 5 seconds; goes back on failure | Moving to "เสร็จแล้ว" with open steps: OV-18 lists them |
| Stage menu (...), Next stage, Move to | Click | Opens OV-22, or moves one stage on | Same page | Same as dragging | Same as dragging |
| Card: people | Click | Opens OV-23 | Same page | Avatars update | – |
| Stage tab (phone) | Click, or swipe | Shows that stage | Same page | – | – |
| Next busy day | Click | Goes to the next day with jobs | Same page | – | Shown on an empty day |

### OMS: Production calendar

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Tab: board, calendar, my tasks | Click | Switches view, keeping the date | [Production board](./04-oms-ui-specification.md#production-board), [My tasks](./04-oms-ui-specification.md#my-tasks), or same page | – | – |
| Previous, next month | Click | Changes the month; on phones, the week | Same page | Skeleton | – |
| Day | Click, or Enter | Opens OV-24 | Same page | – | – |
| Open board (เปิดบอร์ด), in OV-24 | Click | Opens that day | [Production board](./04-oms-ui-specification.md#production-board) | – | – |
| Job, in OV-24 | Click | Opens the job | [Production details](./04-oms-ui-specification.md#production-details) | – | – |
| Edit capacity (ปรับจำนวนที่รับได้), in OV-24 | Click | Opens OV-25 | Same page | Day label updates | – |

### OMS: My tasks

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Tab: board, calendar, my tasks | Click | Switches view | [Production board](./04-oms-ui-specification.md#production-board), [Production calendar](./04-oms-ui-specification.md#production-calendar), or same page | – | – |
| Step checkbox | Click, or Space | Marks the step done, or not done | Same page | Ticks at once; "ยังไม่บันทึก" with retry on failure | – |
| Last step done | Automatic | Asks "ย้ายไปขั้นถัดไปไหม" in the row | Same page | Job moves; undo for 5 seconds | Never moves without an answer |
| Job name | Click | Opens the job | [Production details](./04-oms-ui-specification.md#production-details) | – | – |
| Filter: today, all | Click | Changes the list | Same page | – | – |

### OMS: Production details

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Main button: next stage | Click | Moves one stage on | Same page | Badge and history change; undo for 5 seconds | Same as the board |
| Step checkbox | Click, or Space | Marks the step | Same page | Same as My tasks | – |
| Assign (มอบหมาย) | Click | Opens OV-23 | Same page | Avatars update | – |
| Report a problem (แจ้งปัญหา) | Click | Marks the job blocked, with a reason | Same page | Card and dashboard show it | Reason is required |
| Reference photo | Click | Opens OV-31 | Same page | – | – |
| Print (พิมพ์) | Click | Opens the kitchen card | Print view, new tab | – | No prices |
| Order number | Click | Opens the order | [Order details](./04-oms-ui-specification.md#order-details) | – | Plain text for roles that can't see orders |
| Back | Click | Returns to the same day | [Production board](./04-oms-ui-specification.md#production-board) | – | – |

### OMS: Delivery and pickup schedule

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Type: all, delivery, pickup | Click | Shows one or both | Same page; the address changes | Counts update | – |
| Previous, next, date | Click | Changes the day | Same page | Skeleton | – |
| Search | Type | Finds an order number, name or phone on this day | Same page | No match offers to search all days | – |
| Card | Click, or Enter | Opens the stop | [Delivery details](./04-oms-ui-specification.md#delivery-details) | – | – |
| Driver | Select | Assigns a driver | Same page | Saved tick; goes back on failure | Delivery only |
| Send out (ออกส่ง) | Click | Status to "กำลังจัดส่ง" | Same page | Badge changes; undo for 5 seconds | Needs a driver and a ready order |
| Mark delivered (ส่งแล้ว) | Click | Opens OV-26 | Same page | Badge changes | Only while out for delivery |
| Hand over (มอบสินค้า) | Click | Opens OV-28 | Same page | Badge changes | Only when ready. Not ready: disabled with "ยังผลิตไม่เสร็จ" |
| Copy address (คัดลอกที่อยู่), call (โทร) | Click | Copies, or calls | Phone app, or same page | "คัดลอกแล้ว" | – |
| Order number | Click | Opens the order | [Order details](./04-oms-ui-specification.md#order-details) | – | – |

### OMS: Delivery details

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Send out (ออกส่ง) | Click | Status to "กำลังจัดส่ง" | Same page | Badge changes; undo for 5 seconds | Needs a driver and a ready order |
| Mark delivered (ส่งแล้ว) | Click | Opens OV-26 | Same page | Badge changes; order completes | – |
| Could not deliver (ส่งไม่สำเร็จ) | Click | Opens OV-27 | Same page | Badge changes | – |
| Open in maps (เปิดแผนที่) | Click | Opens the address in a map app | Map app | – | – |
| Call (โทร), copy (คัดลอก) | Click | Calls, or copies the address | Phone app, or same page | "คัดลอกแล้ว" | – |
| Driver | Select | Changes the driver | Same page | Saved tick | Not after delivery |
| Order number | Click | Opens the order | [Order details](./04-oms-ui-specification.md#order-details) | – | – |
| Back | Click | Returns to the same day | [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule) | – | – |

### OMS: Staff list

Also has everything in [Any list](#oms-any-list). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Row | Click, or Enter | Opens the person | [Staff profile](./04-oms-ui-specification.md#staff-profile) | – | – |
| Invite (เชิญพนักงาน) | Click | Opens OV-29 | Same page | Row appears as "รอตอบรับ" | – |
| Tab: roles | Click | Opens roles | [Roles and permissions](./04-oms-ui-specification.md#roles-and-permissions) | – | Owner only |
| Row menu: resend invite | Click | Sends it again | Same page | Toast | Only while waiting; once a minute |
| Row menu: switch off access | Click | Blocks sign in | Same page | Badge changes | OV-18. Not for yourself or the last owner |

### OMS: Staff profile

Also has everything in [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Role | Select | Shows what changes, then waits for Save | Same page | Gains and losses are listed | Saving opens OV-30. Not for yourself |
| Switch off access (ปิดการเข้าใช้) | Click | Blocks sign in | Same page | Badge changes | OV-18. Open jobs are listed to hand over |
| Work item | Click | Opens the job | [Production details](./04-oms-ui-specification.md#production-details) | – | – |
| Back | Click | Returns with filters kept | [Staff list](./04-oms-ui-specification.md#staff-list) | – | – |

### OMS: Roles and permissions

Also has everything in [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Role | Click | Shows that role's permissions | Same page | – | Unsaved changes: OV-17 |
| Permission | Select | None, view, edit or manage | Same page | The row is marked as changed | Owner is locked. Edit includes view |
| Add role (เพิ่มตำแหน่ง) | Click | Adds a copy of the current role to rename | Same page | Name is focused | Name is required and unique |
| Delete role (ลบตำแหน่ง) | Click | Deletes it | Same page | Toast | OV-18. With people in it: OV-34 |
| Save (บันทึก) | Click | Applies to everyone in the role | Same page | Toast | OV-30 with the number of people |
| Back | Click | Returns | [Staff list](./04-oms-ui-specification.md#staff-list) | – | – |

### OMS: Any report

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Report tab | Click | Opens that report, keeping the dates | [Sales report](./04-oms-ui-specification.md#sales-report), [Order report](./04-oms-ui-specification.md#order-report), [Inventory report](./04-oms-ui-specification.md#inventory-report), [Production report](./04-oms-ui-specification.md#production-report) | Skeleton | – |
| Dates (30 วันล่าสุด) | Click | Opens OV-06 | Same page; the address changes | Cards reload | At most 12 months |
| Compare (เทียบช่วงก่อน) | Click | Adds the previous period | Same page | A second line and the change in % | Off when there is no earlier data |
| Chart or table | Click | Switches that card | Same page | – | – |
| Chart point or bar | Hover, tap or arrow keys | Shows the values | Same page | Label by the point | – |
| Download (ดาวน์โหลด) | Click | Saves the table as a file | Same page | Button shows progress, then toast | Disabled when empty |
| Wider range (ขยายช่วงเวลา) | Click | Uses the last 90 days | Same page | – | Shown only when empty |

### OMS: Sales report

Also has everything in [Any report](#oms-any-report). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Category or product row | Click | Shows those orders | [Order list](./04-oms-ui-specification.md#order-list) | Filter chips are set | – |

### OMS: Order report

Also has everything in [Any report](#oms-any-report). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Status row | Click | Shows those orders | [Order list](./04-oms-ui-specification.md#order-list) | Filter chips are set | – |

### OMS: Inventory report

Also has everything in [Any report](#oms-any-report). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Item row | Click | Shows its movements | [Stock movements](./04-oms-ui-specification.md#stock-movements) | Filter chips are set | – |

### OMS: Production report

Also has everything in [Any report](#oms-any-report). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Late job row | Click | Opens the job | [Production details](./04-oms-ui-specification.md#production-details) | – | – |

### OMS: Store profile

Also has everything in [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Settings tab | Click | Opens that group | [General settings](./04-oms-ui-specification.md#general-settings), [Display preferences](./04-oms-ui-specification.md#display-preferences), or same page | – | Unsaved changes: OV-17 |
| Upload logo | Click or drop | Replaces the logo | Same page | Progress, then preview | JPEG, PNG or WebP |
| Opening hours | Select | Sets each day, or closed | Same page | – | Closing after opening |
| Add closed day (เพิ่มวันหยุด) | Click | Opens OV-06 and adds the dates | Same page | – | If orders exist that day: a warning with the list |

### OMS: General settings

Also has everything in [Any form](#oms-any-form). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Settings tab | Click | Opens that group | [Store profile](./04-oms-ui-specification.md#store-profile), [Display preferences](./04-oms-ui-specification.md#display-preferences), or same page | – | Unsaved changes: OV-17 |
| Lead time, jobs per day, low stock level | Type, or - and + | Sets the number | Same page | Says where customers see it | Whole numbers, 0 or more |
| Add, edit or remove time slot | Click | Changes the slot rows | Same page | – | Slots can't overlap. Booked slots can close but not be removed |
| Add, edit or remove delivery area | Click | Changes the area and fee | Same page | – | Fee 0 or more |

### OMS: Display preferences

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Settings tab | Click | Opens that group | [Store profile](./04-oms-ui-specification.md#store-profile), [General settings](./04-oms-ui-specification.md#general-settings), or same page | – | – |
| Any choice | Select | Applies at once | Same page | Saved tick | Stored on this device only |

### OMS: Sign in

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Email, password | Type | Fills the field | Same page | – | Both are required |
| Show password (แสดง) | Click | Shows or hides the text | Same page | Label changes to "ซ่อน" | – |
| Sign in (เข้าสู่ระบบ) | Click, or Enter | Checks and opens the start page, or the page first asked for | [Dashboard](./04-oms-ui-specification.md#dashboard) | Button shows progress. Wrong details: one message above the button, password cleared | After repeated failures: wait time is shown |
| Forgot password (ลืมรหัสผ่าน) | Click | Shows an email field | Same page, second state | Always the same message: "ถ้ามีบัญชีนี้ เราส่งลิงก์ให้แล้ว" | Email is required |
| Set password (ตั้งรหัสผ่าน), from an emailed link | Type twice, then click | Saves it and signs in | [Dashboard](./04-oms-ui-specification.md#dashboard) | Toast. Link used or expired: "ลิงก์หมดอายุแล้ว" with "ขอลิงก์ใหม่" | Third state of this page, for invites and forgotten passwords. The rule is shown before typing; both must match |

## Storefront pages, control by control

Same columns as above.

### Storefront: Storefront shell: on every page

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Skip link (ข้ามไปเนื้อหาหลัก) | Tab, then Enter | Focus jumps to the main content | Same page | – | Visible only on focus |
| Logo | Click | Goes home | [Home](./05-ecommerce-ui-specification.md#home) | – | In checkout too; the cart is kept |
| Category link | Click | Opens the listing, or the builder for "ออกแบบเค้ก" | [Product listing](./05-ecommerce-ui-specification.md#product-listing), [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder) | Current link is marked | – |
| Search (ค้นหา) | Click, type | Opens OV-42 | Same page | – | – |
| Account (บัญชี) | Click | Signed in: opens OV-54. Signed out: sign in | [Sign in and register](./05-ecommerce-ui-specification.md#sign-in-and-register), or [Profile](./05-ecommerce-ui-specification.md#profile), [Order history](./05-ecommerce-ui-specification.md#order-history), [Saved addresses](./05-ecommerce-ui-specification.md#saved-addresses) from the menu | – | – |
| Cart (ตะกร้า) | Click | Opens the cart | [Cart](./05-ecommerce-ui-specification.md#cart) | The count updates and is announced | – |
| Menu (menu) | Click | Opens OV-41 | Same page | – | Phones only |
| Footer link | Click | Opens contact, policies, LINE or order tracking | [Track an order](./05-ecommerce-ui-specification.md#track-an-order), policy page, or LINE app | – | – |
| Footer heading | Click | Folds or opens | Same page | Arrow turns | Phones only |
| Help (ช่วยเหลือ) | Click | Shows phone and LINE | Same page, popover | – | Checkout header only |

### Storefront: Home

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Choose a cake (เลือกเค้ก) | Click | Opens the cake listing | [Product listing](./05-ecommerce-ui-specification.md#product-listing) | – | – |
| Design your own (ออกแบบเอง), Start (เริ่มออกแบบ) | Click | Opens the builder | [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder) | If a draft exists: OV-49 | – |
| Category tile | Click | Opens that category; Custom opens the builder | [Product listing](./05-ecommerce-ui-specification.md#product-listing), [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder) | – | – |
| Occasion chip | Click | Opens the listing with that occasion | [Product listing](./05-ecommerce-ui-specification.md#product-listing) | Chip is set there | – |
| See all (ดูทั้งหมด) | Click | Opens the listing, sorted by popular | [Product listing](./05-ecommerce-ui-specification.md#product-listing) | – | – |
| Product card | Click | Opens the product or set | [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Set detail](./05-ecommerce-ui-specification.md#set-detail) | – | – |
| Row: previous, next | Click, swipe or arrow keys | Scrolls the row | Same page | – | Disabled at each end |
| Promotion | Click | Opens the products in it | [Product listing](./05-ecommerce-ui-specification.md#product-listing) | – | – |

### Storefront: Product listing

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Filter option | Click | Desktop: filters at once. Phone: waits in OV-43 | Same page; the address changes | Count is announced; the grid dims | An option with no results shows (0) and is disabled |
| Price range | Type or drag | Filters after leaving the field | Same page | Same as above | Lowest can't be above highest |
| Date needed (วันที่ต้องการ) | Click | Hides what can't be ready by then | Same page | Same as above | Not before today |
| Filter (phone) | Click | Opens OV-43 | Same page | Button shows the count | – |
| Sort (เรียงตาม) | Click | Opens OV-44 | Same page; the address changes | The grid dims, then reorders | Popular is the default |
| Chip remove (×), Clear all (ล้างทั้งหมด) | Click | Removes one or all | Same page | Count is announced | – |
| Product card | Click | Opens the product or set | [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Set detail](./05-ecommerce-ui-specification.md#set-detail) | Coming back restores position and loaded items | Sold out cards still open |
| Load more (ดูเพิ่มเติม) | Click | Adds the next items | Same page | Spinner; focus moves to the first new card | Leaves at the end, with "ครบแล้ว" |
| Design a cake instead (ออกแบบเค้กเอง) | Click | Opens the builder | [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder) | – | Shown when nothing matches |
| Retry (ลองอีกครั้ง) | Click | Loads again, filters kept | Same page | Progress | Only after a failure |

### Storefront: Product detail

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Photo | Click | Opens OV-46 | Same page | – | – |
| Thumbnail, swipe | Click or swipe | Changes the photo | Same page | "2 จาก 5" | – |
| Option answer | Click, or arrow keys | Selects it; price, photo, stock and earliest date update | Same page | Edge, tint and check; the new price is announced | Required groups have "(ต้องเลือก)". Combinations that don't exist are disabled with a reason |
| Message (ข้อความบนเค้ก) | Type | Adds words to the cake | Same page | Count "12/25" | Optional. Over the limit: error, and typing is not cut off |
| Add-on (- 0 +) | Click | Changes the amount; price updates | Same page | Price is announced | 0 to the maximum |
| Quantity (- 1 +) | Click or type | Changes the amount | Same page | – | 1 to the stock left: "เหลือ 3 ชิ้น" |
| Add to cart (เพิ่มลงตะกร้า) | Click | Adds it and opens OV-45 | Same page | Button shows progress; the cart count goes up | A missing answer: scrolls to it, marks it, focuses it. Never disabled for that. Sold out: replaced by the next date |
| Update cart (อัปเดตตะกร้า) | Click | Saves the change | [Cart](./05-ecommerce-ui-specification.md#cart) | Toast in the cart | Replaces "Add" when opened from the cart |
| Details heading | Click | Folds or opens | Same page | Arrow turns | Phones only |
| Related product | Click | Opens it | [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Set detail](./05-ecommerce-ui-specification.md#set-detail) | – | – |
| Category label | Click | Opens that category | [Product listing](./05-ecommerce-ui-specification.md#product-listing) | – | – |

### Storefront: Custom cake builder

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Step in the list | Click | Goes to that step | Same page, that step; the address changes | Focus on the question | Finished steps and the next one only. Later ones are disabled: "ทำขั้นก่อนหน้าให้ครบก่อน" |
| Answer | Click, or arrow keys | Selects it; drawing, price and earliest date update | Same page | Check mark; price is announced | Size, flavor, cream and color are required |
| Decoration | Click | Adds or removes it | Same page | "เลือกแล้ว 2 จาก 3" | Optional. At the limit the rest are disabled with the reason |
| Upload photo (อัปโหลดรูป) | Click, drop or camera | Adds a reference | Same page | Progress; failed tiles offer retry | Optional, up to 5. JPEG, PNG or WebP |
| Message (ข้อความบนเค้ก) | Type | Shows on the drawing | Same page | Count "12/25" | Optional, with a limit set by size |
| Next (ถัดไป) | Click | Checks this step and goes on | Same page, next step | Focus on the new question | Missing answer: marked and focused. Stays active |
| Back (ย้อนกลับ) | Click | Goes to the step before; answers are kept | Same page, or [Home](./05-ecommerce-ui-specification.md#home) (from step 1) | – | – |
| See summary (ดูสรุป) | Click | Opens OV-48 | Same page | – | Phones and tablets |
| Edit (แก้ไข), in review | Click | Goes to that step, then "กลับไปตรวจสอบ" returns | Same page | – | An answer that no longer fits is named |
| Add to cart (เพิ่มลงตะกร้า) | Click | Adds the cake, clears the draft and opens OV-45 | Same page | Button shows progress | All required steps. If something sold out meanwhile: goes to that step |
| Update cart (อัปเดตตะกร้า) | Click | Saves the change | [Cart](./05-ecommerce-ui-specification.md#cart) | Toast in the cart | Replaces "Add" when opened from the cart |
| Start over (เริ่มใหม่) | Click | Clears every answer | Same page, step 1 | – | OV-50 |

### Storefront: Set detail

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Photo | Click | Opens OV-46 | Same page | – | – |
| Customize (ปรับแต่ง), Swap (เปลี่ยน) | Click | Opens OV-47 for that item | Same page | The row shows the new choice and added price | Items marked "รวมในเซ็ต" have no button |
| Add-on (- 0 +) | Click | Changes the amount | Same page | Price is announced | 0 to the maximum |
| Add to cart (เพิ่มลงตะกร้า) | Click | Adds the set and opens OV-45 | Same page | Progress; count goes up | Unfinished items: scrolls to the first and says "เหลืออีก 1 รายการ" |
| Update cart (อัปเดตตะกร้า) | Click | Saves the change | [Cart](./05-ecommerce-ui-specification.md#cart) | Toast in the cart | When opened from the cart |

### Storefront: Cart

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Item name, photo | Click | Opens the product or set | [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Set detail](./05-ecommerce-ui-specification.md#set-detail) | – | – |
| Edit (แก้ไข) | Click | Opens the item with its answers | [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder), [Set detail](./05-ecommerce-ui-specification.md#set-detail) | – | – |
| Quantity (- 1 +) | Click or type | Changes the amount and total | Same page | Amount locks briefly; goes back on failure | 1 to the stock left. Minus at 1 is disabled; use remove |
| Remove (ลบ) | Click | Takes it out | Same page | Toast with undo, 5 seconds | No confirmation, because undo exists |
| Accept new price (รับราคาใหม่) | Click | Keeps the item at today's price | Same page | Mark clears | Needed before checkout |
| Discount code (ใส่โค้ดส่วนลด) | Click, type, "ใช้โค้ด" | Applies the code | Same page | New line in the total, or the reason it doesn't apply | One code at a time. "ลบโค้ด" removes it |
| Checkout (ชำระเงิน) | Click | Goes to checkout | [Checkout](./05-ecommerce-ui-specification.md#checkout) | Progress while stock is checked | Blocked by sold out items or unaccepted prices; scrolls to them |
| Continue shopping (เลือกซื้อต่อ) | Click | Back to the shop | [Product listing](./05-ecommerce-ui-specification.md#product-listing) | – | – |
| Best seller (empty cart) | Click | Opens the product | [Product detail](./05-ecommerce-ui-specification.md#product-detail) | – | – |

### Storefront: Checkout

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Sign in (เข้าสู่ระบบ) | Click | Signs in and comes back with everything kept | [Sign in and register](./05-ecommerce-ui-specification.md#sign-in-and-register) | Details fill in | Optional |
| Name, phone, email | Type | Fills the section | Same page | Errors on leaving a field | Name and phone are required. Phone: 9 or 10 digits, starting with 0. Email is optional |
| Section: continue (ต่อไป) | Click | Checks the section, folds it and opens the next | Same page | Focus on the next heading | Missing fields are marked |
| Section: edit (แก้ไข) | Click | Opens that section again | Same page | Later answers are kept if still valid | Changing the method clears the slot, and says so |
| Delivery or pickup | Select | Shows the address, or the shop's address | Same page | Delivery fee updates | Required |
| Saved address | Select | Uses it | Same page | – | Signed in only |
| Address fields | Type or select | Postcode fills district and province | Same page | Outside the area: offers pickup | Required for delivery |
| Date | Click, or arrow keys | Shows that day's slots | Same page | Slots load | Days that can't work are disabled with a reason |
| Time slot | Select | Holds the choice | Same page | – | Required. Full slots are disabled: "เต็มแล้ว" |
| Payment choice | Select | Shows that method's details | Same page | – | Required |
| Summary (phone) | Click | Opens or folds the items | Same page | – | – |
| Discount code (ใส่โค้ดส่วนลด) | Click, type, "ใช้โค้ด" | Applies the code | Same page | Same as Cart | Same as Cart |
| Pay (ชำระ ฿1,530) | Click | Checks everything and sends the order once | [Order confirmation](./05-ecommerce-ui-specification.md#order-confirmation) | Button locks with "กำลังส่งคำสั่งซื้อ" | Errors are listed on top with links. Slot taken: section 4 reopens. Card refused: stays here with the reason |
| Back to cart (กลับไปตะกร้า) | Click | Returns; answers are kept for this visit | [Cart](./05-ecommerce-ui-specification.md#cart) | – | – |

### Storefront: Order confirmation

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Save QR (บันทึก QR) | Click | Saves the picture | Same page | Toast | PromptPay only |
| New QR (สร้าง QR ใหม่) | Click | Makes a new code and timer | Same page | Progress | When the time runs out. If the slot is gone: choose a new one |
| Upload slip (อัปโหลดสลิป) | Click or camera | Sends the slip; status to "รอตรวจสลิป" | Same page | Progress, then "ร้านกำลังตรวจสลิป" | One picture. Can be replaced until reviewed |
| Copy account number (คัดลอก) | Click | Copies it | Same page | "คัดลอกแล้ว" | Transfer only |
| Track order (ติดตามออเดอร์) | Click | Opens tracking for this order | [Track an order](./05-ecommerce-ui-specification.md#track-an-order) | – | – |
| Create account (สร้างบัญชี) | Click | Opens register with the details filled in | [Sign in and register](./05-ecommerce-ui-specification.md#sign-in-and-register) | The order joins the account | Guests only |
| Continue shopping (เลือกซื้อต่อ) | Click | Goes home | [Home](./05-ecommerce-ui-specification.md#home) | – | – |

### Storefront: Track an order

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Order number, phone | Type | Fills the form | Same page | – | Both are required |
| Track (ติดตาม) | Click, or Enter | Shows the order under the form | Same page | Skeleton. No match: one message for both fields | – |
| Pay now (ชำระเงิน) | Click | Opens payment for the order | [Order confirmation](./05-ecommerce-ui-specification.md#order-confirmation) | – | Only while unpaid |
| Contact shop (ติดต่อร้าน) | Click | Shows phone and LINE | Same page, popover | – | – |
| Track another (ดูออเดอร์อื่น) | Click | Clears the form | Same page | Focus on the order number | – |

### Storefront: Sign in and register

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Tab: sign in, register | Click | Switches the form; the email or phone is kept | Same page | – | – |
| Show password (แสดง) | Click | Shows or hides it | Same page | Label changes | – |
| Sign in (เข้าสู่ระบบ) | Click, or Enter | Signs in and returns to the page before | [Profile](./05-ecommerce-ui-specification.md#profile), [Checkout](./05-ecommerce-ui-specification.md#checkout), or the page before | Progress. Wrong details: one message | Both fields are required |
| Register (สมัครสมาชิก) | Click | Creates the account and returns | [Profile](./05-ecommerce-ui-specification.md#profile), [Checkout](./05-ecommerce-ui-specification.md#checkout), or the page before | Progress. Already registered: offers sign in | Name, phone or email, and password. The password rule is shown before typing |
| Forgot password (ลืมรหัสผ่าน) | Click | Shows an email or phone field | Same page, second state | The same message whether or not the account exists | Required |
| Set password (ตั้งรหัสผ่าน), from a sent link | Type twice, then click | Saves it and signs in | [Profile](./05-ecommerce-ui-specification.md#profile) | Toast. Link used or expired: "ลิงก์หมดอายุแล้ว" with "ขอลิงก์ใหม่" | Third state of this page. Both must match |
| Continue as guest (ซื้อโดยไม่สมัคร) | Click | Returns to checkout | [Checkout](./05-ecommerce-ui-specification.md#checkout) | – | Only when coming from checkout |

### Storefront: Any account page

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Account tab | Click | Opens that page | [Profile](./05-ecommerce-ui-specification.md#profile), [Order history](./05-ecommerce-ui-specification.md#order-history), [Saved addresses](./05-ecommerce-ui-specification.md#saved-addresses) | Current tab is marked | – |
| Sign out (ออกจากระบบ) | Click | Signs out; the cart is kept | [Home](./05-ecommerce-ui-specification.md#home) | Toast | – |

### Storefront: Profile

Also has everything in [Any account page](#storefront-any-account-page). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Edit (แก้ไข) | Click | Opens that section's fields in place | Same page | – | – |
| Save (บันทึก) | Click | Saves the section | Same page | Section closes; saved tick | Same field rules as Checkout |
| Cancel (ยกเลิก) | Click | Closes without saving | Same page | – | – |
| Change password (เปลี่ยนรหัสผ่าน) | Click | Asks for the current and new one | Same page | Toast | Current must be right; new must meet the rule |

### Storefront: Order history

Also has everything in [Any account page](#storefront-any-account-page). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Filter: active, past | Click | Changes the list | Same page | Count is announced | – |
| Order card | Click | Opens the order | [Order details](./05-ecommerce-ui-specification.md#order-details) | – | – |
| Order again (สั่งอีกครั้ง) | Click | Puts the items in the cart at today's prices | [Cart](./05-ecommerce-ui-specification.md#cart) | Progress. Items no longer sold are listed | If nothing can be added: stays here and says why |
| Load more (ดูเพิ่มเติม) | Click | Adds older orders | Same page | Spinner | – |
| Go to shop (ไปเลือกเค้ก) | Click | Opens the listing | [Product listing](./05-ecommerce-ui-specification.md#product-listing) | – | Empty list only |

### Storefront: Order details

Also has everything in [Any account page](#storefront-any-account-page). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Pay (ชำระเงิน), upload slip (อัปโหลดสลิป) | Click | Opens payment for the order | [Order confirmation](./05-ecommerce-ui-specification.md#order-confirmation) | – | Only while unpaid, or after a refused slip |
| Cancel order (ยกเลิกออเดอร์) | Click | Opens OV-52 | Same page | Badge changes | Until production starts. After that: "ติดต่อร้าน" instead |
| Order again (สั่งอีกครั้ง) | Click | Same as Order history | [Cart](./05-ecommerce-ui-specification.md#cart) | – | Finished or cancelled orders |
| Item photo | Click | Opens OV-46 | Same page | – | – |
| Contact shop (ติดต่อร้าน) | Click | Shows phone and LINE | Same page, popover | – | – |
| Back | Click | Returns to the list | [Order history](./05-ecommerce-ui-specification.md#order-history) | – | – |

### Storefront: Saved addresses

Also has everything in [Any account page](#storefront-any-account-page). Rows below add to it or replace it.

| Control | Trigger | Result | Goes to | Feedback | Rules |
|---|---|---|---|---|---|
| Add address (เพิ่มที่อยู่) | Click | Opens OV-51 | Same page | New card is highlighted | – |
| Edit (แก้ไข) | Click | Opens OV-51 filled in | Same page | – | – |
| Set as default (ตั้งเป็นค่าเริ่มต้น) | Click | Moves the default mark | Same page | Saved tick | Hidden on the current default |
| Delete (ลบ) | Click | Deletes it | Same page | Toast | OV-53 |
