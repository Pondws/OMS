# OMS design decisions

Continues [the shared decisions](../DESIGN-DECISIONS.md) D-01 to D-24. These are numbered D-O.

## Made

**D-O01 The brief's palette is used as given.** #74747A and #A63D3D are back, as the brief states them twice. This replaces D-03 and D-04. One thing is added: #74747A doesn't reach 4.5:1 on muted and tinted grounds, so supporting text there is #58585F.

**D-O02 Destructive actions are never solid red.** #A63D3D is too close to the primary rose #A94360 to tell apart at a glance. A pale ground, an icon and a verb do it instead.

**D-O03 Order status and payment status look different.** Badge for work, filling circle for money. Two badges side by side were read as one thing with two values.

**D-O04 Payment is not a step in the progress.** The brief's workflow places payment after confirmation, but deposits come before and balances at the door. Two rules connect them instead, see [04](./04-orders.md#order-status-and-payment-status).

**D-O05 The six production statuses are the brief's.** Baking, decorating and packing are checklist steps inside a job. This replaces the stage columns in the earlier documents.

**D-O06 Completed is only reached through the quality check.** Dropping a card into that column is not possible, so a cake can't skip the check by accident.

**D-O07 Staff can cancel until production starts.** After that only managers and admins can, until the order is sent out. There is no out for delivery status yet, so for now that means until it is completed.

**D-O08 Option groups are shared, templates choose.** A question is built once. Each cake picks the questions it needs and can narrow the answers, so cakes differ without copying.

**D-O09 A panel for jobs and stock, pages for orders.** Short work stays beside its list. An order is too long for a panel and is often kept open.

**D-O10 Cards for sets and discounts.** People recognize a set by what is inside and a discount by what it gives. Neither is compared column by column.

**D-O11 Stock is adjusted by counting, not by difference.** People count things; the system can do the subtraction.

**D-O12 Movements can't be edited.** Corrections are new movements, so the history can be trusted.

**D-O13 Access has four levels per area.** ไม่เห็น, ดู, แก้ไข, จัดการ are readable in a table. Six special approvals cover the exceptions.

**D-O14 The kitchen sees no prices, phone numbers or addresses.** They are not needed to bake, and job cards get printed and left around.

**D-O15 Delivery and pickup share one schedule.** Same counter, same hours, same cakes.

**D-O16 No bottom tab bar on phone.** See [21](./21-responsive-guidelines.md#navigation).

**D-O17 Reports share a frame, not a layout.** Each has the charts its questions need.

**D-O18 The custom cake price is final.** Staff type the price and the customer pays it. There is no quote step.

**D-O19 The deposit is 50% from ฿500.** Smaller orders need none. A manager can take less with a reason.

**D-O20 Stock is deducted when the order becomes ready.** The quality check is not built yet, so the change to พร้อมส่งหรือรับ does it. Until then the reserved amount is shown, with a warning when stock is short.

**D-O22 One order has one date and one place.** Two deliveries are two orders.

**D-O23 The shop has one branch.** No page has a branch switch or a branch filter.

**D-O25 One discount per order, typed in baht.** Discount codes come later, so there is nothing to combine.

**D-O28 The storefront is a separate app.** As in D-01. Shared components stay in `apps/admin` until work on the storefront starts.

## Open: please decide

The design works with the assumption in the last column until you say otherwise.

| | Question | Why it matters | Assumed |
|---|---|---|---|
| D-O21 | How many jobs a day, and is it counted in jobs or hours? | Decides which days are full | 18 jobs. A wedding cake counts as one, which may be too little |
| D-O24 | Are slips checked by people or by a service? | Work for staff | By people. PromptPay confirms itself only if a bank connection is built |
| D-O26 | Which messages go to customers, and through which channel? | LINE needs an official account | LINE when out for delivery, rescheduled, cancelled and refunded |
| D-O27 | Which VAT rate and document formats? | Legal | Left blank. Please confirm with the shop's bookkeeper |

## Consistency review

| Checked | Result |
|---|---|
| Every module and item in the brief has a page, dialog or section | All 15 modules, 326 listed items |
| Every page has a specification, a screen and an entry in the inventory | 60 of 60 |
| Every screen is mentioned in the documents | 156 of 156 |
| Every component in the brief has all six descriptions | 49 of 49 |
| Every flow in the brief has a diagram and other paths | 18 of 18 |
| Every row of controls has all eight attributes | 308 of 308 |
| Status words are the same on screens and in documents | 27 of 27 words |
| Links between documents, and between screens, lead somewhere | All. 1,600 in the documents; every link between screens |
| Diagrams render | 23 of 23 |
| Text and controls fit at 1440, 820 and 390px | 156 of 156 screens, measured |
| Text contrast | Meets 4.5:1 with D-O01 |
| Application code, styles, dependencies | None written or changed |

### Found and corrected

- Product master data: the product form and variant page now use master data; the per-product option groups and the occasion tags in product settings were replaced. The sample product for variants is now เค้กสตรอว์เบอร์รี, as in the brief.
- The variant table no longer scrolls sideways at 1440 and 820px.

- The earlier documents used other production stages, roles and two other colors. They now point here for the OMS.
- The production board's last column was cut off at 1440px, and one job was marked late an hour too early.
- Staff could collect money on delivery but had only viewing access to payments. They now have แก้ไข; refunds still need จัดการ.
- Product colors on the delivery calendar did not match the product types.
- On phone, section tabs in settings, products and notifications showed only two items. They now use the full width.
- The tablet order table hid the status behind the edge. Less important columns now leave first.

### Known limits

- Screens use drawings in place of photos, and the map is an illustration.
- 11 of the desktop screens also have a tablet version and 52 a phone version. The others follow the written rules in each module.
- Nothing has been tried with the bakery's own staff. The order form, quality check and failed delivery are the ones to test first.
- Contrast was calculated. Screen readers and real phones can only be tested once something is built.
