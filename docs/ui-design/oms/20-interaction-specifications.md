# Interaction specifications

What every control in the OMS does. 308 controls, with trigger, action, navigation, state change, validation, success, error and confirmation.

- **Shared sections first.** "Every list", "Every form" and "Every dialog" apply everywhere. A page's own table adds to them, and wins where it says something different.
- **–** means nothing applies: no validation, no message or no confirmation.
- **Same page** means the address does not change, unless stated.
- A button that can't be used yet is visible, disabled, and explains why. An action a role may never use is left out.
- Every row with **เลิกทำ** can be undone for 5 seconds, so it has no confirmation.

## App shell

Screens: [Search](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Search), [NotiPop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-NotiPop), [UserMenu](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-UserMenu), [Menu-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Menu-m)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Skip link (ข้ามไปเนื้อหาหลัก)** | Click, or Enter | Focus moves to the main content | Same page | Visible only while focused | – | Focus outline on the heading | Target page shows its own error with ลองอีกครั้ง | – |
| **Logo** | Click, or Enter | Opens the start page chosen in preferences | Dashboard by default | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Sidebar item** | Click, or Enter | Opens that module | The module's main page | Becomes the current item | – | – | Target page shows its own error with ลองอีกครั้ง | Leave without saving, if a form changed |
| **Sidebar count** | Click, or Enter | Opens the list already filtered to what is counted | Orders, Production or Inventory | Filter chip appears | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Collapse menu** | Click, or Enter or Space | Switches between full and icon sidebar | Same page | Remembered on this device | – | Menu changes width | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Menu button (phone)** | Click, or Enter | Opens the full menu over the page | Menu panel | Page behind can't be used | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Breadcrumb** | Click, or Enter | Goes up one level | Parent page with its filters and position kept | – | – | – | Target page shows its own error with ลองอีกครั้ง | Leave without saving, if a form changed |
| **Global search** | Click, or Enter | Opens the command menu. Also Ctrl or Cmd + K | Same page | Focus in the field | Searches from 2 characters | Results in groups | Opens with its own error and ลองอีกครั้ง | – |
| **Command menu result** | Click, or Enter | Opens the record, or runs the command. Arrow keys and Enter | The record, or the command's form | Menu closes | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Notification bell** | Click, or Enter | Shows the 5 latest | Popover | Stays unread until opened | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Notification in the popover** | Click, or Enter | Opens what it is about | The order, job, item or payment | Marked read, count goes down | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Mark all read (อ่านทั้งหมด)** | Click, or Enter or Space | Marks every notification read | Same page | Count disappears | – | Toast with เลิกทำ for 5 seconds | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **See all (ดูทั้งหมด)** | Click, or Enter | Opens the notification center | Notification center | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **User menu** | Click, or Enter | Shows name and four links | Menu | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **My profile (โปรไฟล์ของฉัน)** | Click, or Enter | Opens the person's own staff page | Staff details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Display, notification settings** | Click, or Enter | Opens the personal section | General preferences or Notification preferences | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Sign out (ออกจากระบบ)** | Click, or Enter or Space | Ends this session | Sign in page | Drafts stay on this device for 7 days | – | Message on the sign in page | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Only when a form has changes |
| **Settings (ตั้งค่า)** | Click, or Enter | Opens settings | Store profile | Settings is current | – | – | Target page shows its own error with ลองอีกครั้ง | – |

## Every list

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Saved view or tab** | Click, or arrow keys | Shows that group from page 1 | Same page, address changes | Tab selected, other filters stay | – | Result count announced | Previous choice stays; message beside it | – |
| **Search field** | Type | Filters 300 ms after typing stops. Escape clears | Same page, address changes | Page returns to 1 | Any length; thai and latin | Result count announced | Message under the field | – |
| **Filter button** | Click, or Enter | Opens its choices; several can be picked | Popover; bottom sheet on phone | Chip appears, page returns to 1 | – | Result count announced | Opens with its own error and ลองอีกครั้ง | – |
| **Date range** | Click, or Enter | Calendar with วันนี้, 7 วัน, 30 วัน and custom | Popover; full screen on phone | Chip shows the range | End can't be before start | Result count announced | Opens with its own error and ลองอีกครั้ง | – |
| **Filter chip ×** | Click, or Enter or Space | Removes that filter | Same page | Focus moves to the next chip | – | Result count announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Clear all (ล้างทั้งหมด)** | Click, or Enter or Space | Removes every filter, keeps the tab | Same page | Focus moves to search | – | Result count announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Phone filter button (ตัวกรอง)** | Click, or Enter | Opens all filters in one sheet | Bottom sheet, board Filters-m | Changes wait for แสดงผล | – | Button shows the number of results | Opens with its own error and ลองอีกครั้ง | – |
| **Column heading** | Click, or Enter or Space | Sorts up, down, then back to default | Same page, address changes | Arrow shows the direction | – | Direction announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Sort button** | Click, or arrow keys | Changes the order | Same page | Button shows the choice | – | – | Previous choice stays; message beside it | – |
| **Row or card** | Click, or Enter | Opens the record. Controls inside the row don't trigger it | Details page or panel | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Row menu (...)** | Click, or Enter | Lists what this person can do with this record | Menu | Impossible actions are disabled and say why | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Row check box** | Click, or Enter or Space | Selects the row. The heading box selects the page | Same page | Bulk bar replaces filters; count shown | – | Count announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Clear selection (เลิกเลือก)** | Click, or Enter or Space | Deselects everything | Same page | Filters return | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Page number, previous, next** | Click, or Enter or Space | Shows that page from the top | Same page, address changes | Selection is cleared | Previous and next are disabled at the ends | Range announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Rows per page** | Click, or arrow keys | 10, 20 or 50 rows | Same page | Remembered on this device | – | – | Previous choice stays; message beside it | – |
| **Export (ส่งออก)** | Click, or Enter | Makes a CSV of the rows matching the filters | Same page | Button shows progress | At most 10,000 rows; otherwise asks for a shorter range | Toast “ส่งออก 24 รายการแล้ว” | Toast “ส่งออกไม่สำเร็จ” with ลองอีกครั้ง | – |
| **Retry (ลองอีกครั้ง)** | Click, or Enter or Space | Loads again with the same filters | Same page | Skeleton | – | Content appears | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Previous, next day, week or month** | Click, or Enter or Space | Moves the period by one. The label between them opens a calendar | Same page, address changes | Content reloads | – | Period announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Back to the start page (กลับหน้าแรก), when there is no access** | Click, or Enter | Leaves the page | The role's start page | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |

## Every form

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Text, number or money field** | Type | Accepts input | Same page | Form becomes changed | When leaving the field; while typing once it has an error | Error disappears when fixed | Message under the field | – |
| **Select, combobox, multi-select** | Click, or arrow keys | Opens choices, filters while typing | Same page | Chosen value or chips | Required or limit | – | Previous choice stays; message beside it | – |
| **Date or time field** | Click, or Enter | Calendar or time list; typing also works | Popover | – | Format and allowed range | – | Opens with its own error and ลองอีกครั้ง | – |
| **Switch** | Click, or Enter or Space | Turns the setting on or off | Same page | Word changes with it | – | Saved with the form, unless the page says it saves at once | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Section menu** | Click, or Enter or Space | Scrolls to the section and moves focus there | Same page | Section marked current | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Add (เพิ่ม)** | Click, or Enter or Space | Adds an empty row to a list in the form | Same page | Focus in the new row | Stops at the limit and says so | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Move up, move down, drag handle** | Drag, or button or menu | Changes the order | Same page | First can't go up, last can't go down | – | New position announced | Returns to its place; toast says why | – |
| **Save (บันทึก)** | Click, or Enter | Checks all fields, then saves | Stays, or returns to where the person came from | Button shows progress and can't be pressed twice | All fields | Toast “บันทึกแล้ว” | Everything typed stays; problems listed on top, focus on the first | – |
| **Cancel (ยกเลิก)** | Click, or Enter | Leaves the form | Where the person came from | Nothing is saved | – | – | Target page shows its own error with ลองอีกครั้ง | Leave without saving, if something changed |
| **Keep editing (แก้ไขต่อ), leave (ออกโดยไม่บันทึก)** | Click, or Enter or Space | Closes the question, or leaves | Same page, or the link that was pressed | Changes are lost only when leaving | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |

## Every dialog, panel and menu

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Close (×), Escape, click outside** | Click, or Enter or Space | Closes it | Same page | Focus returns to what opened it | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Click outside does nothing when something was typed; × asks first |
| **Cancel, back (ยกเลิก, กลับ)** | Click, or Enter or Space | Closes without changes | Same page | Focus returns to what opened it | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Menu item** | Click, or Enter or Space | Runs the action or opens its dialog | As stated by the item | Menu closes. Arrow keys move, letters jump | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Undo in a toast (เลิกทำ)** | Click, or Enter or Space | Reverses the change | Same page | Everything returns, including related records | Within 5 seconds; stays while focused or hovered | “ย้อนกลับแล้ว” | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Safe choice (ไม่ลบ, ไม่ปิด, ไม่ยกเลิก, กลับไปแก้)** | Click, or Enter or Space | Closes the question and keeps everything | Same page | Has focus when the question opens | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |

## Dashboard

Screens: [Main](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Range (วันนี้, 7 วัน, 30 วัน)** | Click, or arrow keys | Recalculates sales, new orders and charts | Same page, address changes | Cards show skeletons | – | Values announced | Previous choice stays; message beside it | – |
| **Custom range (กำหนดเอง)** | Click, or Enter | Opens the date range | Popover | Button shows the range | At most 1 year | – | Opens with its own error and ลองอีกครั้ง | – |
| **Create order (สร้างออเดอร์)** | Click, or Enter | Starts an order | Create order, step 1 | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Needs attention item** | Click, or Enter | Opens the matching work already filtered | Production, Orders, Payments or Inventory | Filter chip appears | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Key figure** | Click, or Enter | Opens its source | Sales report, Orders, Payments or Delivery | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Stage** | Click, or Enter | Opens the work in that stage | Orders, Production or Delivery, filtered | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Today's delivery row** | Click, or Enter | Opens that delivery or pickup | Delivery or Pickup details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Chart bar or point** | Click, or Enter | Shows the date and value. Arrow keys move along | Small label | Others fade slightly | – | Value announced | Opens with its own error and ลองอีกครั้ง | – |
| **Recent order** | Click, or Enter | Opens the order | Order details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Quick action: record payment** | Click, or Enter | Asks for the order first, then the amount | Record payment | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Quick action: receive stock** | Click, or Enter | Opens stock in | Stock in dialog | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Quick action: hand over** | Click, or Enter | Opens today's pickups | Delivery, pickup filter | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Section links (ดูออเดอร์ทั้งหมด, เปิดตาราง, ดูทั้งหมด, เปิดบอร์ด)** | Click, or Enter | Opens the full version of that card | Orders, Delivery, Orders or Production board | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |

## Orders list

Screens: [Orders](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders), [OrdersBulk](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrdersBulk)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Create order (สร้างออเดอร์)** | Click, or Enter | Starts an order, or offers the saved draft | Create order, step 1 | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Bulk: confirm (ยืนยันออเดอร์)** | Click, or Enter or Space | Confirms selected orders that are waiting | Same page | Status ยืนยันแล้ว | Others are skipped and named | Toast “ยืนยัน 2 ออเดอร์แล้ว” with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Always; lists orders without a deposit |
| **Bulk: create jobs (สร้างงานผลิต)** | Click, or Enter or Space | One job per item that needs making | Same page | Jobs in รอจัดคิว | Confirmed orders without jobs | Toast with ดูบอร์ด | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Always; shows how full the days are |
| **Bulk: print job cards (พิมพ์ใบงาน)** | Click, or Enter | Prints one card per item | Print view, new tab | – | At most 50 | – | Message with the number or address to copy | – |
| **Row menu** | Click, or Enter | Next step, edit, duplicate, print, cancel | Menu, then its dialog | – | By status and role | – | Opens with its own error and ลองอีกครั้ง | – |

## Order details

Screens: [OrderDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail), [OrderDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Primary: confirm (ยืนยันออเดอร์)** | Click, or Enter | Opens the confirm dialog | Confirm order | – | Status รอยืนยัน | – | Opens with its own error and ลองอีกครั้ง | – |
| **Primary: create job (สร้างงานผลิต)** | Click, or Enter | Opens the production job dialog | Create job | – | Status ยืนยันแล้ว | – | Opens with its own error and ลองอีกครั้ง | – |
| **Primary: send to quality check (ส่งตรวจคุณภาพ)** | Click, or Enter | Opens the status dialog with that step chosen | Update status | – | All checklist steps done, or a reason | – | Opens with its own error and ลองอีกครั้ง | – |
| **Primary: send out (ออกส่ง)** | Click, or Enter or Space | Delivery becomes กำลังส่ง | Same page | Customer is told, if turned on | A driver is assigned | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Primary: hand over (มอบสินค้า)** | Click, or Enter | Opens the pickup checks | Pickup details | – | Status พร้อมส่งหรือรับ | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Print (พิมพ์)** | Click, or Enter | Choose order, receipt or job card | Menu, then print view in a new tab | – | Receipt needs a payment | – | Opens with its own error and ลองอีกครั้ง | – |
| **Edit, edit items (แก้ไข, แก้ไขรายการ)** | Click, or Enter | Opens the order in the create form | Create order, filled in | Header shows แก้ไข #1042 | Until production starts. After that a manager can, and the kitchen is told | – | Target page shows its own error with ลองอีกครั้ง | – |
| **More (อื่น ๆ)** | Click, or Enter | Status, job, date, duplicate, refund, cancel | More menu | – | Disabled items say why | – | Opens with its own error and ลองอีกครั้ง | – |
| **Confirm order, in the dialog** | Click, or Enter | Confirms, and creates jobs when ticked | Same page | Order ยืนยันแล้ว; jobs รอจัดคิว | No deposit: the box must be ticked | Toast “ยืนยัน #1048 แล้ว” with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | The dialog itself |
| **Next status choice** | Click, or arrow keys | Chooses the step | Same dialog | Says what else will change | Only allowed steps; backwards needs a reason | – | Previous choice stays; message beside it | – |
| **Change status (เปลี่ยนสถานะ)** | Click, or Enter | Applies the step | Same page | Order, job and delivery move together | Reason when going back | Toast with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | The dialog itself |
| **Cancel order (ยกเลิกออเดอร์)** | Click, or Enter | Cancels order, jobs and delivery; frees the slot | Refund dialog when money was received, otherwise same page | Order ยกเลิก | Reason required. After production starts only managers and admins | Toast “ยกเลิก #1042 แล้ว” | Everything typed stays; problems listed on top, focus on the first | Always. Focus starts on ไม่ยกเลิก |
| **Create a copy (สร้างสำเนา)** | Click, or Enter | New order with the same customer, items and options | Create order, step 2 | Date and payment are empty | Items no longer sold are named and left out | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Create job, in the dialog (สร้างงาน)** | Click, or Enter | Makes one job per chosen item | Production board | Jobs จัดคิวแล้ว when a person and date are set, otherwise รอจัดคิว | Finish time before handover. Full day needs a manager | Toast with ดูบอร์ด | Everything typed stays; problems listed on top, focus on the first | – |
| **Reference photo** | Click, or Enter | Shows it full size; arrow keys move between photos | Photo viewer | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Payment details, record payment** | Click, or Enter | Opens the payment page, or the payment dialog | Payment details, Record payment | – | Record is hidden when nothing is due | – | Opens with its own error and ลองอีกครั้ง | – |
| **Open (เปิด), delivery card** | Click, or Enter | Opens the delivery or pickup | Delivery or Pickup details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Job number** | Click, or Enter | Opens the job | Job details | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Customer name** | Click, or Enter | Opens the customer | Customer details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Call (โทร)** | Click, or Enter | Starts a call | Phone app | – | – | – | Message with the number or address to copy | – |
| **Copy number (คัดลอกเบอร์)** | Click, or Enter or Space | Copies the number | Same page | – | – | Button says คัดลอกแล้ว for 2 seconds | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Add note (เพิ่มบันทึก)** | Click, or Enter | Saves the note with name and time. Enter adds a line, button saves | Same page | Newest first | Not empty | Note appears | Everything typed stays; problems listed on top, focus on the first | – |
| **Change the date, in the menu (เลื่อนวันรับ)** | Click, or Enter | Opens the new date and time | Reschedule | – | Not after handover | – | Opens with its own error and ลองอีกครั้ง | – |

## Create order

Screens: [CreateCustomer](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateCustomer), [CreateItems](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateItems), [CreateFulfil](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateFulfil), [CreateReview](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateReview)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Customer search** | Type | Finds by name, phone or email | Same page | Results as cards | From 2 characters | Result count announced | Message under the field | – |
| **Customer card** | Click, or arrow keys | Chooses the customer and shows allergies | Same page | Summary shows the name | One customer | – | Previous choice stays; message beside it | – |
| **Add customer (เพิ่มลูกค้าใหม่)** | Click, or Enter | Opens the customer form with what was typed | Add customer | Chosen after saving | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Walk-in (ลูกค้าหน้าร้าน ไม่เก็บชื่อ)** | Click, or Enter or Space | Continues without a customer | Same page | Delivery is disabled, pickup only | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Channel chip** | Click, or arrow keys | Sets where the order came from | Same page | – | Required | – | Previous choice stays; message beside it | – |
| **Add a product (+)** | Click, or Enter or Space | Adds one; asks for options when the product has any | Same page, or the configure panel | Summary recalculates | Stock and days in advance | Item appears, total announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Variant choice** | Click, or arrow keys | Chooses size, flavor and so on | Panel | Price, image and availability update | All groups answered; sold out is disabled with the next date | – | Previous choice stays; message beside it | – |
| **Quantity − and +** | Click, or Enter or Space | Changes by one | Same page | Total recalculates. At 1, − is disabled | Up to what can be sold | Number announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Edit options (แก้ตัวเลือก)** | Click, or Enter | Opens the panel with the answers | Configure panel | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Remove item (ลบ)** | Click, or Enter or Space | Removes it | Same page | Total recalculates | – | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Special instructions** | Type | Text to the kitchen | Same page | – | 300 characters | – | Message under the field | – |
| **Delivery or pickup** | Click, or arrow keys | Switches address and times | Same page | Fee recalculates | – | – | Previous choice stays; message beside it | – |
| **Calendar day** | Click, or arrow keys | Chooses the day and shows its slots | Same page | Slot is cleared | Not before the earliest day, full or closed. Managers can open a full day | Slots announced | Previous choice stays; message beside it | Reason, when a manager opens a full day |
| **Time slot** | Click, or arrow keys | Holds the slot for 15 minutes | Same page | – | Slots with room | – | Previous choice stays; message beside it | – |
| **Address** | Click, or arrow keys | Chooses a saved address or adds a new one | Same page, or Add address | Area and fee recalculate | Inside the delivery area | – | Previous choice stays; message beside it | – |
| **Discount code** | Type | Checks on Enter or when leaving | Same page | Total recalculates | Exists, active, minimum met, items fit. The reason is shown | “ลด ฿100 เมื่อซื้อครบ ฿1,000” | Message under the field | – |
| **Payment choice** | Click, or arrow keys | Deposit, full, or not yet | Same page | Amount is filled in | – | – | Previous choice stays; message beside it | – |
| **Method, amount received** | Type | Sets method and amount | Same page | Balance recalculates | Not below the deposit unless a manager gives a reason; not above the total | – | Message under the field | – |
| **Next (ถัดไป)** | Click, or Enter | Checks this step | Next step | Step is ticked | This step only | Step heading gets focus | Everything typed stays; problems listed on top, focus on the first | – |
| **Back (ย้อนกลับ), finished step** | Click, or Enter | Returns to a step | That step | Later answers stay | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Edit, in the review (แก้ไข)** | Click, or Enter | Jumps to that step | That step | Next returns here | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Create order (สร้างออเดอร์ #1049)** | Click, or Enter | Creates order, payment and slot together | Order details | Draft is deleted | Slot, stock and price are checked again; changes are named | Toast “สร้างออเดอร์ #1049 แล้ว” | Everything typed stays; problems listed on top, focus on the first | – |
| **Cancel (ยกเลิก)** | Click, or Enter or Space | Keeps the draft or throws it away | Orders | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | When anything was entered: เก็บร่าง or ทิ้ง |

## Configure cake or set

Screens: [ConfigureCake](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ConfigureCake), [ConfigureSet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ConfigureSet)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Option card, chip or swatch** | Click, or arrow keys | Chooses an answer; price updates | Same panel | Check mark | Limit reached: the rest are disabled and say why | Price announced | Previous choice stays; message beside it | – |
| **Unavailable option** | Click, or arrow keys | Nothing is chosen | Same panel | Disabled | – | Reason is read with the name | Previous choice stays; message beside it | – |
| **Cake message** | Type | Text exactly as it will be written | Same panel | Count of characters | By size: 15, 25 or 40. Emoji are refused with a reason | – | Message under the field | – |
| **Add photo (+)** | Choose or drop a file | Uploads a reference image | Same panel | Progress, then a thumbnail with × | JPEG, PNG, WebP, up to 5 MB, 5 photos | Thumbnail appears | File is marked with the reason and ลองอีกครั้ง | – |
| **Swap item (เปลี่ยน)** | Click, or Enter | Shows alternatives with added price | List in the panel | Price updates | Available alternatives | – | Opens with its own error and ลองอีกครั้ง | – |
| **Add to order (เพิ่มในออเดอร์)** | Click, or Enter | Adds or updates the item | Create order, step 2 | Summary recalculates | Required questions | Item appears | Everything typed stays; problems listed on top, focus on the first | – |

## Products

Screens: [Products](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Products), [ProductDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Type tab** | Click, or arrow keys | Shows one type | Same page | – | – | – | Previous choice stays; message beside it | – |
| **Create product (สร้างสินค้า)** | Click, or Enter | Opens an empty form | Create product | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Attributes (คุณลักษณะ)** | Click, or Enter | Opens the shared variant attributes | Variant attributes | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Row menu: on sale, off sale** | Click, or Enter or Space | Changes whether it sells | Same page | Status and shop change | Needs image, price and allergens to sell | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Row menu: duplicate** | Click, or Enter | New draft with the same content | Create product | SKU is empty | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Row menu: delete** | Click, or Enter | Opens delete, or the list of where it is used | Delete product or Product in use | – | Unused only | – | Opens with its own error and ลองอีกครั้ง | – |
| **Delete product (ลบสินค้านี้)** | Click, or Enter | Deletes it | Products | Past orders keep name and price | – | Toast “ลบแล้ว” | Everything typed stays; problems listed on top, focus on the first | Always |
| **Stop selling instead (ปิดการขายแทน)** | Click, or Enter or Space | Turns the sale off | Products | Status ปิดใช้งาน | – | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Bulk: on, off, add tag** | Click, or Enter or Space | Applies to selected products | Same page | – | Those that can't are named | Toast with the count and เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | When more than 10 |

## Product form

Screens: [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Add image** | Choose or drop a file | Uploads one or more | Same page | Progress on each | JPEG, PNG, WebP, up to 5 MB, 10 images | Thumbnail appears | File is marked with the reason and ลองอีกครั้ง | – |
| **Image** | Click, or Enter | Set as cover, describe, replace, remove | Menu | – | Description is asked for | – | Opens with its own error and ลองอีกครั้ง | – |
| **Type card** | Click, or arrow keys | Shows the sections that type needs | Same page | Other sections hide | – | – | Previous choice stays; message beside it | When hidden sections have content, lists what will go |
| **Manage variants (จัดการตัวเลือก)** | Click, or Enter | Opens variants | Product variants | Form is saved as a draft first | Name and SKU | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Add-on menu** | Click, or Enter | Edit, move, remove | Menu | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **On sale (เปิดขาย)** | Click, or Enter or Space | Sells it after saving | Same page | Preview updates | Needs image, price and allergens | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Missing item link (เพิ่ม)** | Click, or Enter or Space | Goes to the field | Same page | Focus in the field | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |

## Product variants

Screens: [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [VariantEdit](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit), [VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Every control on these screens** | Click, or Enter or Space | Specified in full in product master data | See [08](./product-master-data/08-master-data-interactions.md#product-variants) | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |

## Product sets

Screens: [Sets](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Sets), [SetForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetForm), [SetPreview](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPreview)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Create set (สร้างเซ็ต)** | Click, or Enter | Opens an empty set | Create set | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Set card** | Click, or Enter | Opens the set | Edit set | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Fixed or customizable** | Click, or arrow keys | Shows or hides swaps and questions | Same page | – | – | – | Previous choice stays; message beside it | When swaps exist and would go |
| **Add a product** | Type | Finds a product and adds it | Same page | Separate price recalculates | Not another set; not twice | Item appears | Message under the field | – |
| **Item behavior (คงที่, เปลี่ยนได้, ปรับแต่งได้)** | Click, or arrow keys | Shows what that behavior needs | Same page | – | ปรับแต่งได้ needs a product with options | – | Previous choice stays; message beside it | – |
| **Add alternative (เพิ่มตัวเลือกแทน)** | Click, or Enter | Choose a product and its added price | List | Highest price recalculates | Price 0 or more | Row appears | Opens with its own error and ลองอีกครั้ง | – |
| **Question check boxes** | Click, or Enter or Space | Lets the customer answer it | Same page | Unticked questions are locked to one answer | Locked questions need an answer | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Remove item** | Click, or Enter or Space | Removes it | Same page | Prices recalculate | At least 2 products | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **View as customer (ดูแบบลูกค้า)** | Click, or Enter | Opens the preview | Set preview | Nothing is saved | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Close preview (ปิดตัวอย่าง)** | Click, or Enter or Space | Closes it | Set form | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |

## Custom cake configuration

Screens: [CakeOptions](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeOptions), [CakeTemplate](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeTemplate), [CakePreview](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakePreview), [CakeDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Tab (กลุ่มตัวเลือก, แม่แบบเค้ก, ตัวอย่างและราคา)** | Click, or Enter | Switches page | That page | – | – | – | Target page shows its own error with ลองอีกครั้ง | Leave without saving, if something changed |
| **Group in the list** | Click, or arrow keys | Opens its settings | Same page | Group highlighted | – | – | Previous choice stays; message beside it | Leave without saving, if something changed |
| **New group (สร้างกลุ่มใหม่)** | Click, or Enter or Space | Adds an empty group | Same page | Focus in the name | Name is unique | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Group menu** | Click, or Enter | Duplicate, see templates, delete | Menu | – | Delete only when unused | – | Opens with its own error and ลองอีกครั้ง | Delete always asks |
| **Selection type** | Click, or arrow keys | Changes which settings appear | Same page | Limit shows for several | Can't change while in open orders | – | Previous choice stays; message beside it | – |
| **Edit answer (แก้ไข)** | Click, or Enter | Opens the answer | Edit answer | – | Name required, price 0 or more | – | Opens with its own error and ลองอีกครั้ง | – |
| **Available switch** | Click, or Enter or Space | Turns an answer on or off | Same page | Templates update after saving | One answer must remain in a required group | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Save group** | Click, or Enter | Saves it | Same page | Templates change, orders don't | – | Toast “บันทึกแล้ว” | Everything typed stays; problems listed on top, focus on the first | Names the templates when more than one uses it |
| **Template card** | Click, or arrow keys | Opens its questions | Same page | – | – | – | Previous choice stays; message beside it | – |
| **New template, duplicate** | Click, or Enter or Space | Empty, or a copy | Same page | Not on sale until saved | Name; at least one question | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Add question (เพิ่มคำถาม, เพิ่ม)** | Click, or Enter or Space | Adds a group to the template | Same page | Moves out of unused | – | Question appears at the end | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Question settings (ตั้งค่า)** | Click, or Enter | Answers offered, required, limit | Question settings | – | Required needs at least one answer | – | Opens with its own error and ลองอีกครั้ง | – |
| **Use group defaults** | Click, or Enter or Space | Removes the template's own settings | Same dialog | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Add a rule (เพิ่มเงื่อนไข)** | Click, or Enter | Forbids a pair of answers | Same page | Rule listed | Must leave an answer in required questions; reason needed | Rule appears | Everything typed stays; problems listed on top, focus on the first | – |
| **Remove rule** | Click, or Enter or Space | Deletes it | Same page | – | – | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Template picker in the preview** | Click, or arrow keys | Loads that template | Same page | Answers start over | – | – | Previous choice stays; message beside it | – |
| **Preview answers** | Click, or arrow keys | Same as in an order | Same page | Drawing, price and kitchen summary update | Rules apply | Price announced | Previous choice stays; message beside it | – |
| **Change image (เปลี่ยนรูป)** | Choose or drop a file | Replaces the answer's picture | Same dialog | Preview changes | JPEG, PNG, WebP, up to 5 MB | Thumbnail appears | File is marked with the reason and ลองอีกครั้ง | – |
| **Use for this template (ใช้กับแม่แบบนี้)** | Click, or Enter | Keeps the settings for this template only | Cake templates | Marked as changed from the group | Required questions keep an answer | Row updates | Everything typed stays; problems listed on top, focus on the first | – |

## Inventory

Screens: [Inventory](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory), [InventoryDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDetail), [Movements](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Movements), [InventoryDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Order soon card** | Click, or Enter | Opens the item | Item details | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **See all (ดูทั้ง 5 รายการ)** | Click, or Enter or Space | Filters to low and empty | Same page | Filter chip | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Receive, use, adjust** | Click, or Enter | Opens the dialog, with the item filled in from its panel | Stock dialog | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **History (ประวัติ, ดูทั้งหมด)** | Click, or Enter | Opens movements, filtered to the item from its panel | Movement history | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Item field** | Click, or arrow keys | Chooses the item and shows its unit | Same dialog | Before and after appear | – | – | Previous choice stays; message beside it | – |
| **Save receipt (บันทึกรับเข้า)** | Click, or Enter | Adds stock and updates the cost | Same page | Quantity, value and status change | Above 0; expiry not in the past; cost over 20% different is pointed out | Toast “รับวิปครีม 12 ลิตรแล้ว” | Everything typed stays; problems listed on top, focus on the first | – |
| **Save use (บันทึกเบิกออก)** | Click, or Enter | Takes stock out | Same page | Manager is told when below minimum | Not more than in stock; reason required | Toast | Everything typed stays; problems listed on top, focus on the first | – |
| **Review count (ตรวจสอบ)** | Click, or Enter | Compares the count with the system | Same page, or the second question | – | 0 or more | Toast | Everything typed stays; problems listed on top, focus on the first | When the difference is over 50% |
| **Confirm count (ยืนยันยอด 12 ชิ้น)** | Click, or Enter | Saves the counted number | Same page | Movement ปรับยอด | Box “นับซ้ำแล้ว” ticked | Toast | Everything typed stays; problems listed on top, focus on the first | The dialog itself |
| **Reference in history** | Click, or Enter | Opens the job or delivery note | Job details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |

## Production

Screens: [Production](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Production), [ProductionBoard](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard), [ProductionCalendar](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionCalendar), [ProductionList](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionList), [ProductionDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail), [ProductionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Previous day, next day** | Click, or Enter or Space | Shows that day | Same page, address changes | – | – | Date announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **View tab** | Click, or Enter | Overview, board, calendar or list | That view, same day and filters | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Manage late jobs (จัดการ)** | Click, or Enter or Space | Filters to late jobs | Job list | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Block in the day plan** | Click, or Enter | Opens the job | Job details | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Job card** | Click, or Enter | Opens the job | Job details | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Schedule (จัดคิว)** | Click, or Enter | Opens the schedule dialog | Schedule job | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Start (เริ่มทำ), continue (ทำต่อ)** | Click, or Enter or Space | Starts or resumes | Same page | Job กำลังทำ; order กำลังผลิต | Someone is assigned; missing stock is pointed out | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Drag a card, or menu ย้ายไป** | Drag, or button or menu | Moves the job | Same page | Same as the buttons | Allowed moves only; other columns are dimmed | Position announced; เลิกทำ | Returns to its place; toast says why | – |
| **Send to check (ส่งตรวจ)** | Click, or Enter | Opens the quality check | Quality check | Card says รอตรวจคุณภาพ; order ตรวจคุณภาพ when all its jobs are ready | Checklist finished, or a reason | – | Opens with its own error and ลองอีกครั้ง | – |
| **Calendar day** | Click, or Enter | Shows that day's jobs | Board for that day | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Capacity (กำลังผลิตต่อวัน)** | Click, or Enter | Opens the setting | Production settings | – | Managers and admins | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Create job (สร้างงาน)** | Click, or Enter | Job from an order, or for shop stock | Create job | – | Product, quantity, finish time | – | Opens with its own error and ลองอีกครั้ง | – |
| **Checklist step** | Click, or Enter or Space | Ticks a step with name and time | Same panel | Progress changes | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Unticking asks when someone else ticked it |
| **Change people (เปลี่ยน, มอบหมาย)** | Click, or Enter | Opens assign staff | Assign staff | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Assign (มอบหมาย 2 คน)** | Click, or Enter | Assigns the chosen people | Same page | They get a notification | At least 1; over capacity is a warning | Toast | Everything typed stays; problems listed on top, focus on the first | – |
| **Schedule, in the dialog** | Click, or Enter | Sets date, time and priority | Same page | Job จัดคิวแล้ว when someone is assigned | Finish before handover; full day needs a manager | Toast with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | – |
| **Put on hold (พักงาน)** | Click, or Enter | Pauses the job | Same page | Job พักงาน; sales told when ticked | Reason required | Toast | Everything typed stays; problems listed on top, focus on the first | – |
| **Pass (ผ่านและเสร็จงาน)** | Click, or Enter | Completes the job | Finished message | Job เสร็จแล้ว, stock deducted, order พร้อมส่งหรือรับ when all jobs are done | All checks and one photo | “JOB-311 ผ่านการตรวจ” with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | – |
| **Fail (ไม่ผ่าน ส่งแก้)** | Click, or Enter | Sends it back with what to fix | Job details | Job กำลังทำ; order กำลังผลิต | Reason required | Toast; the baker is told | Everything typed stays; problems listed on top, focus on the first | – |
| **Next job (งานถัดไป)** | Click, or Enter | Opens the person's next job | Job details | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Print job card (พิมพ์ใบงาน)** | Click, or Enter | Prints without prices | Print view, new tab | – | – | – | Message with the number or address to copy | – |
| **Cancel job, in the menu** | Click, or Enter or Space | Cancels one job | Same page | Job ยกเลิก; the order stays | Reason. Managers and admins | Toast | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Always |
| **Links to stock and calendar (คลัง, ปฏิทิน)** | Click, or Enter | Opens stock needed today, or the calendar | Inventory, filtered, or Production calendar | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |

## Delivery and pickup

Screens: [Delivery](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery), [DeliveryCalendar](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryCalendar), [DeliveryList](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryList), [DeliveryDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDetail), [PickupDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PickupDetail), [DeliveryDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DeliveryDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Delivery, pickup or all** | Click, or arrow keys | Filters the schedule | Same page | – | – | Count announced | Previous choice stays; message beside it | – |
| **Manage slots (จัดการรอบเวลา, ปรับจำนวนต่อรอบ)** | Click, or Enter | Opens the setting | Delivery settings | – | Managers and admins | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Week or month** | Click, or arrow keys | Changes the calendar | Same page | – | – | – | Previous choice stays; message beside it | – |
| **Calendar cell** | Click, or Enter or Space | Shows everything in that slot | Delivery list, filtered | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Order on the schedule** | Click, or Enter | Opens it | Delivery or Pickup details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Send out (ออกส่ง)** | Click, or Enter or Space | Starts the delivery | Delivery details | กำลังส่ง; customer told, if turned on | Driver assigned, all items ticked | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Item loaded check box** | Click, or Enter or Space | Ticks an item | Same page | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Open map (เปิดแผนที่)** | Click, or Enter | Opens the address | Map app | – | – | – | Message with the number or address to copy | – |
| **Copy address (คัดลอก)** | Click, or Enter or Space | Copies it | Same page | – | – | Button says คัดลอกแล้ว | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Call, LINE** | Click, or Enter | Contacts the recipient | Phone or LINE | – | – | – | Message with the number or address to copy | – |
| **Change driver (เปลี่ยน)** | Click, or Enter | Shows drivers and their stops | Assign driver | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Assign (มอบหมาย)** | Click, or Enter | Sets the driver | Delivery details | Driver is told | One driver, or an outside carrier with a tracking number | Toast | Everything typed stays; problems listed on top, focus on the first | – |
| **Reschedule (เลื่อนนัด, นัดใหม่)** | Click, or Enter | Opens the new date and time | Reschedule | – | Not after it is handed over | – | Opens with its own error and ลองอีกครั้ง | – |
| **Confirm new time (นัดใหม่ 21 ธ.ค. 11:00)** | Click, or Enter | Moves it and frees the old slot | Same page | เลื่อนนัด until that day; job time moves | Slot with room; reason; not before the job can be done | Toast; customer told when ticked | Everything typed stays; problems listed on top, focus on the first | – |
| **Failed (ส่งไม่สำเร็จ)** | Click, or Enter | Asks why and what next | Failed delivery | – | Status กำลังส่ง | – | Opens with its own error and ลองอีกครั้ง | – |
| **Save failure (บันทึก)** | Click, or Enter | Records the attempt | Reschedule, or the schedule | ส่งไม่สำเร็จ | Reason and next step. Damaged goods open the damage report | Toast; a manager is told | Everything typed stays; problems listed on top, focus on the first | – |
| **Report damage (แจ้งความเสียหาย)** | Click, or Enter | Records it and starts the fix | Schedule, job or refund | Remake creates an urgent job | Type, level, fix, at least 1 photo | Toast; a manager is told | Everything typed stays; problems listed on top, focus on the first | – |
| **Delivered (ยืนยันส่งแล้ว)** | Click, or Enter | Opens proof of delivery | Proof of delivery | – | Status กำลังส่ง | – | Opens with its own error and ลองอีกครั้ง | – |
| **Confirm delivery, in the dialog** | Click, or Enter | Finishes it | Schedule | ส่งแล้ว; order สำเร็จ; payment ชำระแล้ว when collected | Balance collected, or a manager's reason; photo or signature | Toast “ส่ง #1042 แล้ว” with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | – |
| **Pickup checks** | Click, or Enter or Space | Ticks name, cake and extras | Same page | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Handed over (มอบสินค้าแล้ว)** | Click, or Enter | Finishes the pickup | Schedule | รับแล้ว; order สำเร็จ | All checks. Money due opens Record payment first | Toast with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | – |
| **No-show (บันทึกว่าไม่มารับ)** | Click, or Enter | Reschedule or cancel | Reschedule | ส่งไม่สำเร็จ with reason ไม่มารับ | 1 hour after the time | – | Opens with its own error and ลองอีกครั้ง | – |
| **Print delivery notes (พิมพ์ใบส่งของ)** | Click, or Enter | Prints the filtered stops | Print view, new tab | – | At most 50 | – | Message with the number or address to copy | – |

## Customers

Screens: [Customers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Customers), [CustomerDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CustomerDetail), [CustomerDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CustomerDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Add customer (เพิ่มลูกค้า)** | Click, or Enter | Opens the form | Add customer | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Import (นำเข้า)** | Choose or drop a file | Uploads CSV, matches columns, shows what will happen | Import steps in a dialog | – | Phone is the key; bad rows are listed | Toast with the counts | File is marked with the reason and ลองอีกครั้ง | Shows new, updated and skipped before starting |
| **Phone, in the form** | Type | Looks for the same number | Same dialog | Existing customer appears with ใช้คนนี้ | 9 or 10 digits | – | Message under the field | – |
| **Use this one (ใช้คนนี้)** | Click, or Enter | Opens the existing customer, or chooses them in an order | Customer details, or Create order | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Save customer** | Click, or Enter | Adds or changes the customer | Customer details | Allergies appear on open orders and jobs | Name and phone | Toast | Everything typed stays; problems listed on top, focus on the first | – |
| **Add address, save address (บันทึกที่อยู่)** | Click, or Enter | Adds an address | Same page | Can become the default | Postal code; outside the area is a warning | Toast with the fee | Everything typed stays; problems listed on top, focus on the first | – |
| **Address menu** | Click, or Enter | Edit, make default, delete | Menu | – | Addresses in open orders can't be deleted | – | Opens with its own error and ลองอีกครั้ง | – |
| **Create order (สร้างออเดอร์)** | Click, or Enter | Starts with this customer | Create order, step 2 | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Order in the history** | Click, or Enter | Opens it | Order details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Add internal note** | Click, or Enter | Saves with name and time | Same page | – | Not empty | Note appears | Everything typed stays; problems listed on top, focus on the first | – |
| **Call** | Click, or Enter | Starts a call | Phone app | – | – | – | Message with the number or address to copy | – |
| **Delete customer, in the menu** | Click, or Enter or Space | Removes personal details, keeps order totals | Customers | – | No open orders. Admin only | Toast | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Always; can't be undone |

## Discounts

Screens: [Discounts](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Discounts), [DiscountForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountForm), [DiscountDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountDetail)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Create discount (สร้างส่วนลด)** | Click, or Enter | Opens an empty form | Create discount | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **On and off switch** | Click, or Enter or Space | Starts or pauses it | Same page | Status changes | Not for expired ones | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Copy (ทำสำเนา)** | Click, or Enter | New discount with the same content | Create discount | Code and dates empty | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Percentage or fixed** | Click, or arrow keys | Changes the amount fields | Same page | Sentence updates | Locked once used | – | Previous choice stays; message beside it | – |
| **Amount, cap** | Type | Sets the benefit | Same page | Sentence and example update | 1 to 100%, or above 0 baht | – | Message under the field | – |
| **Code or automatic** | Click, or arrow keys | Shows or hides the code | Same page | – | Code 3 to 20 letters or digits, unique | – | Previous choice stays; message beside it | – |
| **Applies to** | Click, or arrow keys | Everything, categories or products | Same page | Picker appears | At least one when limited | – | Previous choice stays; message beside it | – |
| **Save and schedule (บันทึกและตั้งเวลา)** | Click, or Enter | Saves it | Discounts | ตั้งเวลาไว้ or กำลังใช้ by date | End after start; price can't fall below 0 | Toast | Everything typed stays; problems listed on top, focus on the first | When it overlaps another discount |
| **Pause (พัก)** | Click, or Enter or Space | Stops new use | Same page | ปิดอยู่; orders keep their discount | – | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **See all orders (ดูทั้ง 86)** | Click, or Enter | Opens orders with this code | Orders, filtered | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |

## Payments

Screens: [Payments](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Payments), [PaymentList](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentList), [PaymentDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDetail), [PaymentDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Range** | Click, or arrow keys | Recalculates the figures | Same page | – | – | – | Previous choice stays; message beside it | – |
| **Outstanding card, see all** | Click, or Enter | Opens orders with a balance | Payment history, ค้างชำระ | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Payment or order row** | Click, or Enter | Opens the order's payments | Payment details | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Record payment (บันทึกรับเงิน)** | Click, or Enter | Opens the dialog; asks for the order when there is none | Record payment | – | Something is due | – | Opens with its own error and ลองอีกครั้ง | – |
| **Method card** | Click, or arrow keys | Shows what the method needs: cash, slip or QR | Same dialog | – | Methods turned on in settings | – | Previous choice stays; message beside it | – |
| **Amount chips (เต็มจำนวน, ครึ่งหนึ่ง)** | Click, or Enter or Space | Fills the amount | Same dialog | Result line updates | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Save payment (บันทึก ฿715)** | Click, or Enter | Records the money | Same page | ชำระบางส่วน or ชำระแล้ว | Above 0, not over the balance. Slip for transfers | Toast “รับเงิน ฿715 แล้ว” | Everything typed stays; problems listed on top, focus on the first | – |
| **Save deposit (บันทึกมัดจำ)** | Click, or Enter | Records the deposit | Same page | ชำระบางส่วน; order can be confirmed | Not below the minimum; a manager may with a reason | Toast | Everything typed stays; problems listed on top, focus on the first | – |
| **Show QR (พร้อมเพย์)** | Click, or Enter | Shows a QR for the exact amount | Same dialog | Waits; expires after 15 minutes | – | “ได้รับเงินแล้ว” once confirmed | Opens with its own error and ลองอีกครั้ง | – |
| **Check slip (ตรวจ)** | Click, or Enter | Opens the slip beside the order | Check slip | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Confirm amount (ยืนยันยอด)** | Click, or Enter | Accepts the slip | Same page | Payment status changes | Amounts match | Toast; the next slip opens | Everything typed stays; problems listed on top, focus on the first | – |
| **Amount differs (ยอดไม่ตรง)** | Click, or Enter or Space | Records the amount really received | Record payment | Balance recalculates | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Reject (ไม่ผ่าน)** | Click, or Enter | Rejects the slip | Same page | Still unpaid; customer is told | Reason required | Toast | Everything typed stays; problems listed on top, focus on the first | – |
| **Refund (คืนเงิน)** | Click, or Enter | Opens the refund | Refund | – | Money received. Managers and admins | – | Opens with its own error and ลองอีกครั้ง | – |
| **Save refund (บันทึกคืนเงิน ฿715)** | Click, or Enter | Records the refund | Payment details | คืนเงินแล้ว when all is returned, otherwise ชำระบางส่วน | Above 0, not over received; method and reason | Toast | Everything typed stays; problems listed on top, focus on the first | The dialog itself; the button names the amount |
| **Later (ไว้ทีหลัง)** | Click, or Enter or Space | Leaves the refund open | Order details | รอคืนเงิน appears under needs attention | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Receipt (ใบเสร็จ)** | Click, or Enter | Opens the receipt | Print view, new tab | Takes the next number once | Something is paid | – | Message with the number or address to copy | – |
| **View slip (เปิดดู)** | Click, or Enter | Shows it full size | Photo viewer | – | – | – | Opens with its own error and ลองอีกครั้ง | – |

## Staff and roles

Screens: [Staff](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Staff), [StaffDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-StaffDetail), [Roles](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Roles), [StaffDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-StaffDialogs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Invite (เชิญพนักงาน)** | Click, or Enter | Opens the invitation | Invite staff | – | Admin | – | Opens with its own error and ลองอีกครั้ง | – |
| **Send invitation (ส่งคำเชิญ)** | Click, or Enter | Sends an email valid for 7 days | Staff list | รอตอบรับ | Email valid and not already used; role | Toast | Everything typed stays; problems listed on top, focus on the first | – |
| **Send again (ส่งคำเชิญอีกครั้ง)** | Click, or Enter or Space | Sends a new link; the old one stops | Same page | – | Once a minute | Toast | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Row menu** | Click, or Enter | Edit, change role, deactivate | Menu | – | By status | – | Opens with its own error and ลองอีกครั้ง | – |
| **Change role (เปลี่ยนตำแหน่ง)** | Click, or Enter | Applies at once | Staff details | Menus and pages change | One admin must remain; not your own role | Toast | Everything typed stays; problems listed on top, focus on the first | The dialog lists what is gained and lost |
| **Deactivate (ปิดการเข้าใช้)** | Click, or Enter | Signs the person out everywhere | Staff list | ปิดใช้งาน; jobs move | Not yourself, not the last admin; someone takes the jobs | Toast | Everything typed stays; problems listed on top, focus on the first | Always |
| **Assign work (มอบหมายงาน)** | Click, or Enter | Choose unassigned jobs | Assign staff | – | – | – | Opens with its own error and ลองอีกครั้ง | – |
| **Role (ตำแหน่ง)** | Click, or Enter | Opens permissions | Roles and permissions | Role is chosen | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Role card** | Click, or arrow keys | Shows its levels for editing | Same page | Admin is locked | – | – | Previous choice stays; message beside it | Leave without saving, if something changed |
| **New role (เพิ่มตำแหน่ง)** | Click, or Enter or Space | Copy of the nearest role | Same page | Name gets focus | Name is unique | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Access level** | Click, or arrow keys | ไม่เห็น, ดู, แก้ไข or จัดการ | Same page | Changed rows are marked | – | – | Previous choice stays; message beside it | – |
| **Special approval** | Click, or Enter or Space | Allows or removes it | Same page | – | Some need a level first, and say so | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Save permissions (บันทึกให้ 3 คน)** | Click, or Enter | Applies to everyone with the role | Same page | Open pages update | Not for admin | Toast | Everything typed stays; problems listed on top, focus on the first | Always; lists the changes |

## Reports

Screens: [ReportSales](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportSales), [ReportOrders](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportOrders), [ReportProducts](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportProducts), [ReportCustomers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportCustomers), [ReportInventory](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportInventory), [ReportProduction](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportProduction), [ReportPayments](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportPayments)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Report tab** | Click, or Enter | Opens another report with the same range | That report | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Date range** | Click, or Enter | Presets and custom | Popover | All cards and charts reload | At most 1 year | – | Opens with its own error and ลองอีกครั้ง | – |
| **Compare (เทียบ 1–20 พ.ย.)** | Click, or Enter or Space | Shows or hides the period before | Same page | Dashed line and differences | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Chart or table (แผนภูมิ, ตาราง)** | Click, or arrow keys | Same data in the other form | Same page | Remembered | – | – | Previous choice stays; message beside it | – |
| **Bar, cell or line point** | Click, or Enter | Shows the exact value | Small label | – | – | Value announced | Opens with its own error and ลองอีกครั้ง | – |
| **Product, customer or item row** | Click, or Enter | Opens it | Product, customer or item | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **See names (ดูรายชื่อ)** | Click, or Enter | Opens customers who have not ordered | Customers, filtered | – | – | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Export CSV (ส่งออก CSV)** | Click, or Enter | Exports the table behind the report | Same page | – | Has data | Toast | Toast “ส่งออกไม่สำเร็จ” with ลองอีกครั้ง | – |
| **Print (พิมพ์)** | Click, or Enter | Page with charts and tables, no menus | Print view, new tab | – | – | – | Message with the number or address to copy | – |

## Notifications

Screens: [Notifications](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Notifications), [SetNoti](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetNoti)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Category** | Click, or arrow keys | Shows one category | Same page | – | – | – | Previous choice stays; message beside it | – |
| **All or unread** | Click, or arrow keys | Filters | Same page | – | – | – | Previous choice stays; message beside it | – |
| **Notification** | Click, or arrow keys | Shows the details | Same page; own page on phone | Marked read | – | – | Previous choice stays; message beside it | – |
| **Action (มอบหมายงาน, เปิดงาน)** | Click, or Enter | Opens the place to act | The dialog or page | – | Says so when it is already handled | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Mark as unread (ยังไม่อ่าน)** | Click, or Enter or Space | Brings back the dot | Same page | Count goes up | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Channel check box** | Click, or Enter or Space | Turns a channel on for a category | Same page | – | In-app can't be off for late jobs and failed deliveries | Saved with the page | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Quiet hours** | Click, or Enter or Space | Sets when LINE stays silent | Same page | – | Start and end differ | Saved with the page | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |

## Settings

Screens: [SetStore](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetStore), [SetBusiness](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetBusiness), [SetAppearance](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetAppearance), [SetOrders](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetOrders), [SetProducts](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetProducts), [SetCake](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetCake), [SetInventory](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetInventory), [SetProduction](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetProduction), [SetDelivery](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetDelivery), [SetPayment](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPayment), [SetTax](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetTax), [SetPrefs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPrefs)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Section** | Click, or Enter | Opens the section | That section | – | – | – | Target page shows its own error with ลองอีกครั้ง | Leave without saving, if something changed |
| **Upload logo** | Choose or drop a file | Shows it in the preview | Same page | Saved with the page | PNG or SVG | Preview changes | File is marked with the reason and ลองอีกครั้ง | – |
| **Opening day check box, hours** | Type | Sets the day | Same page | Closed days leave the calendars | Closing after opening | – | Message under the field | – |
| **Add holiday (เพิ่มวันหยุด)** | Click, or Enter | Dates and a name | Popover | Days close for orders | Days with orders are listed first | Row appears | Opens with its own error and ลองอีกครั้ง | When orders already exist on those days |
| **Remove holiday, slot, area or unit** | Click, or Enter or Space | Removes the row | Same page | – | Those in use by open orders can't go | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Banner color** | Click, or arrow keys | Changes the preview | Same page | – | Four brand pastels | – | Previous choice stays; message beside it | – |
| **Deposit, hours, limits** | Type | Sets the rule | Same page | Applies to new orders only | Within the range shown | – | Message under the field | – |
| **Edit step, slot, area or method** | Click, or Enter | Opens the row | Small dialog | – | Required fields | – | Opens with its own error and ลองอีกครั้ง | – |
| **Add slot (เพิ่มรอบ), area (เพิ่มพื้นที่)** | Click, or Enter | Opens an empty row | Small dialog | – | Times can't overlap; area not twice | Row appears | Opens with its own error and ลองอีกครั้ง | – |
| **Add method (เพิ่มวิธีอื่น)** | Click, or Enter | Name, instructions, proof | Small dialog | Appears in payment dialogs | Name is unique | Row appears | Opens with its own error and ลองอีกครั้ง | – |
| **Save account number** | Click, or Enter | Saves it | Same page | Every admin is told | Password is asked again | Toast | Everything typed stays; problems listed on top, focus on the first | Always; shows old and new |
| **Next document number** | Type | Changes the next number | Same page | – | Can't go back to a used number | – | Message under the field | Always |
| **Preference** | Click, or arrow keys | Applies at once | Same page | Saved for this person | – | “บันทึกให้อัตโนมัติ” | Previous choice stays; message beside it | – |
| **Add tag, unit or step (เพิ่ม, เพิ่มหน่วย)** | Type | Adds it to the list | Same page | Focus stays for the next one | Not twice | Chip or row appears | Message under the field | – |

## Product master data

Screens: [Categories](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories), [CategoryForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm), [Tags](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs), [Attributes](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes), [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs), [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs), [MasterStates](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterStates), [AddOns](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AddOns)

| Control | Trigger | Action | Navigation | State changes | Validation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Every control on these screens** | Click, or Enter or Space | Specified in full in product master data | See [08](./product-master-data/08-master-data-interactions.md) | – | – | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
