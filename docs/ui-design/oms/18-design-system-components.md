# Design system components

The 49 components the OMS is made of. Colors, type, spacing and radius come from [02-design-tokens.md](../02-design-tokens.md); this file adds purpose, variants, content, states, behavior and responsive rules.

All visible together: [Components](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Components) and [States](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-States). Live examples of the shared ones are in the [Cake shop design system](https://claude.ai/artifact/7KeiKP6tM8D8bZiE3JG5yN).

## Rules for all of them

- **States:** default, hover, focus, active, selected, disabled, loading, empty, error and success are defined once in [22](./22-ui-states-accessibility.md). A component lists only what is its own.
- **Reuse:** share a component when its job is the same, not when it only looks the same. Order, payment and delivery status look alike but are kept apart, because their rules differ.
- **Text** inside a component can be one and a half times longer without breaking.

## Navigation

### Sidebar

Seen on [Main](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main).

|  |  |
|---|---|
| **Purpose** | Move between modules |
| **Variants** | Full (240px), icons (60px), full-screen menu on phone |
| **Content** | Logo, 5 groups of links, counts, settings, profile |
| **States** | Open, collapsed, item hidden by role |
| **Interaction** | Collapse button, Ctrl or Cmd + B. The choice is remembered |
| **Responsive** | Icons from 768 to 1023px, menu below |

### Sidebar Item

Seen on [Main](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main).

|  |  |
|---|---|
| **Purpose** | One destination |
| **Variants** | With or without a count |
| **Content** | Icon, label, optional count, address |
| **States** | Default, hover, focus, current |
| **Interaction** | Whole row is the link. Current is announced |
| **Responsive** | Icons only: label becomes a tooltip and the count a small badge |

### Topbar

Seen on [Main](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main).

|  |  |
|---|---|
| **Purpose** | Place, search and personal tools |
| **Variants** | With breadcrumb, with page title (phone) |
| **Content** | Breadcrumb or title, search, bell, avatar |
| **States** | Default, unread notifications, offline |
| **Interaction** | Stays visible while scrolling |
| **Responsive** | Search becomes an icon below 1024px |

### Breadcrumb

Seen on [OrderDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail).

|  |  |
|---|---|
| **Purpose** | Show the way up |
| **Variants** | 2 or 3 levels |
| **Content** | Parent links, current page |
| **States** | Default, hover, focus |
| **Interaction** | Parent keeps its filters and position |
| **Responsive** | Only the current page's name on phone |

### Tabs

Seen on [Orders](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders).

|  |  |
|---|---|
| **Purpose** | Switch between views of the same thing |
| **Variants** | With counts, as links, segmented (2 to 4 short choices) |
| **Content** | Label, optional count |
| **States** | Default, hover, focus, selected, disabled |
| **Interaction** | Arrow keys move, Home and End jump. The address changes |
| **Responsive** | Scroll sideways with the next one partly visible |

## Data display

### Data Table

Seen on [Orders](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders).

|  |  |
|---|---|
| **Purpose** | Compare many records |
| **Variants** | Selectable, grouped by day, plain |
| **Content** | Columns with labels, rows, sort, empty text |
| **States** | Loading, empty, no match, error, row hover, selected |
| **Interaction** | Headings sort, rows open, check boxes select |
| **Responsive** | Less important columns go at 1023px; cards below 768px |

### Stat Card

Seen on [Main](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main).

|  |  |
|---|---|
| **Purpose** | One number that leads somewhere |
| **Variants** | Plain, highlighted (needs attention) |
| **Content** | Label, value, comparison or detail, link |
| **States** | Default, hover, focus, loading, no data (–) |
| **Interaction** | Whole card is the link |
| **Responsive** | 4, then 2 in a row; stays 2 on phone |

### Chart Card

Seen on [ReportSales](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ReportSales).

|  |  |
|---|---|
| **Purpose** | A trend or comparison |
| **Variants** | Bars, line, horizontal bars, share bar, heat map |
| **Content** | Title that says what is shown, unit, data, legend for 2 or more series, table view |
| **States** | Loading, empty, error, point selected |
| **Interaction** | Arrow keys move between points. Table view has the same data |
| **Responsive** | Fewer dates on phone, never smaller text |

### Status Badge

Seen on [Components](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Components).

|  |  |
|---|---|
| **Purpose** | State of a record |
| **Variants** | Order, production, delivery, stock, account |
| **Content** | Tone, icon, word |
| **States** | One look per status |
| **Interaction** | Not interactive |
| **Responsive** | Same size; never shortened |

### Avatar

Seen on [Staff](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Staff).

|  |  |
|---|---|
| **Purpose** | Show a person |
| **Variants** | 24, 32 and 48px, stacked up to 3 |
| **Content** | Name, optional photo, first letter as fallback |
| **States** | Default, photo missing |
| **Interaction** | Name in a tooltip when no name is beside it |
| **Responsive** | Same |

### Tooltip

Seen on [Main](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main).

|  |  |
|---|---|
| **Purpose** | Name an icon or give a reason |
| **Variants** | Label, reason for disabled |
| **Content** | Up to 80 characters |
| **States** | Hidden, visible |
| **Interaction** | Hover after 300 ms, or focus. Escape hides. Never holds needed actions |
| **Responsive** | Not used on touch: the reason is written out |

### Timeline

Seen on [OrderDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail).

|  |  |
|---|---|
| **Purpose** | What happened, in order |
| **Variants** | Activity, delivery history |
| **Content** | Event, person, time |
| **States** | Default, loading, empty |
| **Interaction** | Links inside open records |
| **Responsive** | Same |

## Form

### Text Input

Seen on [Components](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Components).

|  |  |
|---|---|
| **Purpose** | Short text or number |
| **Variants** | Text, number, money, phone, with unit, with icon, with counter |
| **Content** | Label, value, help, error, required or not |
| **States** | Default, hover, focus, filled, error, disabled, read only |
| **Interaction** | Checked when leaving. Money is formatted when leaving |
| **Responsive** | 44px tall and 16px text on touch |

### Textarea

Seen on [CreateItems](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateItems).

|  |  |
|---|---|
| **Purpose** | Longer text |
| **Variants** | With counter |
| **Content** | Same as text input, rows |
| **States** | Same as text input |
| **Interaction** | Grows up to 8 rows |
| **Responsive** | Full width |

### Select

Seen on [Components](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Components).

|  |  |
|---|---|
| **Purpose** | One of a few known choices |
| **Variants** | Normal, inside a filter row |
| **Content** | Label, options, value |
| **States** | Closed, open, focus, error, disabled |
| **Interaction** | Arrow keys and letters |
| **Responsive** | Bottom sheet on phone |

### Combobox

Seen on [InventoryDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-InventoryDialogs).

|  |  |
|---|---|
| **Purpose** | Find one in a long list |
| **Variants** | With add new, with details per row |
| **Content** | Search text, results, empty text |
| **States** | Closed, typing, searching, no result, error |
| **Interaction** | Filters from 1 letter. Enter chooses |
| **Responsive** | Full screen on phone |

### Multi-select

Seen on [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm).

|  |  |
|---|---|
| **Purpose** | Choose several |
| **Variants** | Chips in a field, check boxes in a filter |
| **Content** | Options, chosen values, limit |
| **States** | Empty, chosen, limit reached, error |
| **Interaction** | Backspace removes the last chip |
| **Responsive** | Chips wrap; list becomes a sheet |

### Date Picker

Seen on [CreateFulfil](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateFulfil).

|  |  |
|---|---|
| **Purpose** | A day or a range |
| **Variants** | In page, popover, range with presets |
| **Content** | Value, earliest, full and closed days with reasons |
| **States** | Default, today, selected, in range, unavailable, focus |
| **Interaction** | Arrow keys move days, Page Up and Down months. Typing works |
| **Responsive** | 44px days; full screen for ranges |

### Time Picker

Seen on [CreateFulfil](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateFulfil).

|  |  |
|---|---|
| **Purpose** | A time or a slot |
| **Variants** | Slot cards with room left, exact time list |
| **Content** | Times, room left, length |
| **States** | Available, selected, full, past |
| **Interaction** | Arrow keys |
| **Responsive** | Two columns on phone |

### Checkbox

Seen on [Components](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Components).

|  |  |
|---|---|
| **Purpose** | Yes or no, or several of many |
| **Variants** | With description, select all |
| **Content** | Label, checked, mixed |
| **States** | Off, on, mixed, focus, error, disabled |
| **Interaction** | Space. The label is part of the target |
| **Responsive** | 48px rows in the kitchen |

### Radio Group

Seen on [DiscountForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-DiscountForm).

|  |  |
|---|---|
| **Purpose** | One of 2 to 5 visible choices |
| **Variants** | Plain, cards, swatches |
| **Content** | Group label, options with description |
| **States** | Default, selected, focus, error, disabled with reason |
| **Interaction** | Arrow keys move and choose |
| **Responsive** | Cards stack |

### Switch

Seen on [Components](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Components).

|  |  |
|---|---|
| **Purpose** | Turn something on or off |
| **Variants** | With words beside it |
| **Content** | Label, on or off |
| **States** | Off, on, focus, disabled |
| **Interaction** | Space or click. Needs no saving in lists, saved with the page in forms |
| **Responsive** | Same |

### File Upload

Seen on [Customers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Customers).

|  |  |
|---|---|
| **Purpose** | A document such as CSV or a slip |
| **Variants** | Area, button |
| **Content** | Accepted types, size limit, progress, errors |
| **States** | Empty, dragging over, uploading, done, failed |
| **Interaction** | Drop or choose. Each file can be retried or removed |
| **Responsive** | Button only on phone, with camera |

### Image Uploader

Seen on [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm).

|  |  |
|---|---|
| **Purpose** | Product, variant, reference and proof photos |
| **Variants** | Several with order, single, camera first |
| **Content** | Images, limit, cover, description |
| **States** | Empty, uploading, done, failed, limit reached |
| **Interaction** | Drag or use buttons to reorder |
| **Responsive** | Camera first on phone |

### Form Section

Seen on [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm).

|  |  |
|---|---|
| **Purpose** | Group fields that belong together |
| **Variants** | Card, with action |
| **Content** | Title, short description, fields |
| **States** | Default, has errors |
| **Interaction** | An error in the section is counted in the section menu |
| **Responsive** | One column |

## Feedback

### Toast

Seen on [States](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-States).

|  |  |
|---|---|
| **Purpose** | Confirm something finished |
| **Variants** | Done, done with undo, failed |
| **Content** | One sentence, one action |
| **States** | Appears, held by hover or focus, leaves |
| **Interaction** | 5 seconds; failures stay until closed. Announced politely |
| **Responsive** | Full width above the bottom bar |

### Alert

Seen on [States](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-States).

|  |  |
|---|---|
| **Purpose** | Something to know on this page |
| **Variants** | Info, warning, error, success |
| **Content** | Icon, sentence, optional action |
| **States** | Visible |
| **Interaction** | Not closable when it is about safety or money |
| **Responsive** | Action goes under the text |

### Empty State

Seen on [States](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-States).

|  |  |
|---|---|
| **Purpose** | Nothing here yet |
| **Variants** | First use, no match, no access, finished |
| **Content** | Drawing or icon, title, reason, next step |
| **States** | – |
| **Interaction** | One main action |
| **Responsive** | Same |

### Loading State

Seen on [States](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-States).

|  |  |
|---|---|
| **Purpose** | Something is being done |
| **Variants** | Button, whole panel, page |
| **Content** | What is being done, if over 2 seconds |
| **States** | Under 300 ms nothing shows |
| **Interaction** | Button keeps its width and can't be pressed twice |
| **Responsive** | Same |

### Skeleton

Seen on [States](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-States).

|  |  |
|---|---|
| **Purpose** | Page is arriving |
| **Variants** | Table, cards, form, chart |
| **Content** | Shape of the real content |
| **States** | Still when reduced motion is on |
| **Interaction** | Not focusable. Announced once as loading |
| **Responsive** | Follows the phone layout |

### Error State

Seen on [States](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-States).

|  |  |
|---|---|
| **Purpose** | Content failed to load |
| **Variants** | Card, page, offline |
| **Content** | What failed, whether work is safe, retry |
| **States** | Error, retrying |
| **Interaction** | Retry loads only the failed part |
| **Responsive** | Same |

### Confirmation Dialog

Seen on [OrderDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDialogs).

|  |  |
|---|---|
| **Purpose** | Stop before something that can't be undone |
| **Variants** | Normal, destructive, with reason, with list |
| **Content** | Question as title, consequence, two named buttons |
| **States** | Default, working, failed |
| **Interaction** | Focus starts on the safe choice. No “OK” or “Yes” |
| **Responsive** | Bottom sheet, safe choice below |

## Overlays

### Dialog

Seen on [PaymentDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDialogs).

|  |  |
|---|---|
| **Purpose** | A short task without leaving |
| **Variants** | 440px, 560px, 720px |
| **Content** | Title, content, actions |
| **States** | Open, working, error inside |
| **Interaction** | Focus stays inside and returns after |
| **Responsive** | Full screen for forms, bottom sheet for questions |

### Drawer

Seen on [ProductionDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionDetail).

|  |  |
|---|---|
| **Purpose** | Detail beside the list |
| **Variants** | 480px, 640px |
| **Content** | Title, status, content, fixed footer |
| **States** | Open, loading, error |
| **Interaction** | Has its own address; Back closes it |
| **Responsive** | 60 to 70% on tablet, full screen on phone |

### Popover

Seen on [NotiPop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-NotiPop).

|  |  |
|---|---|
| **Purpose** | Small choices or a preview |
| **Variants** | Filter, date, notifications |
| **Content** | Content, optional footer |
| **States** | Open |
| **Interaction** | Opens beside its button, closes with Escape |
| **Responsive** | Bottom sheet |

### Dropdown Menu

Seen on [OrderDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDialogs).

|  |  |
|---|---|
| **Purpose** | Actions for one thing |
| **Variants** | With groups, with disabled reasons |
| **Content** | Items with icon and label |
| **States** | Open, item focus, disabled, destructive last |
| **Interaction** | Arrow keys, letters, Enter |
| **Responsive** | Bottom sheet with 48px rows |

### Command Menu

Seen on [Search](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Search).

|  |  |
|---|---|
| **Purpose** | Find or do anything |
| **Variants** | Orders, customers, products, commands |
| **Content** | Search text, groups, shortcuts |
| **States** | Recent, searching, results, nothing found |
| **Interaction** | Ctrl or Cmd + K. Arrow keys, Enter |
| **Responsive** | Full screen |

## Business

### Order Card

Seen on [Orders-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Orders-m).

|  |  |
|---|---|
| **Purpose** | An order in a list on phone, and in search |
| **Variants** | List, dashboard |
| **Content** | Number, customer, statuses, required date, fulfillment, total |
| **States** | Default, pressed, selected, late |
| **Interaction** | Opens the order. Long press selects |
| **Responsive** | Phone only; desktop uses the table |

### Order Summary

Seen on [CreateItems](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CreateItems).

|  |  |
|---|---|
| **Purpose** | What is in the order and its total |
| **Variants** | While creating, in details |
| **Content** | Customer, items, discount, delivery, total |
| **States** | Empty, recalculating, changed price |
| **Interaction** | Updates after each change and announces the total |
| **Responsive** | Bottom bar with the total on phone; tap to open |

### Order Status Badge

Seen on [Components](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Components).

|  |  |
|---|---|
| **Purpose** | Where the work stands |
| **Variants** | รอยืนยัน, ยืนยันแล้ว, กำลังผลิต, ตรวจคุณภาพ, พร้อมส่งหรือรับ, สำเร็จ, ยกเลิก |
| **Content** | Status |
| **States** | One per status |
| **Interaction** | Not interactive |
| **Responsive** | Same |

### Payment Summary

Seen on [PaymentDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-PaymentDetail).

|  |  |
|---|---|
| **Purpose** | What was paid and what is due |
| **Variants** | Full, compact |
| **Content** | Total, received, due, deposit rule, entries |
| **States** | Unpaid, partially paid, paid, refunded |
| **Interaction** | บันทึกรับเงิน only while something is due |
| **Responsive** | Received and remaining side by side |

### Product Card

Seen on [Sets](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Sets).

|  |  |
|---|---|
| **Purpose** | Recognize a product by its look |
| **Variants** | Set, product picker, phone list |
| **Content** | Image, name, type, price, availability |
| **States** | Default, sold out, off sale, added |
| **Interaction** | Picker adds with +; lists open the product |
| **Responsive** | 3, 2, then 1 in a row |

### Product Variant Editor

Seen on [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants).

|  |  |
|---|---|
| **Purpose** | Manage one product's variants |
| **Variants** | Desktop table, phone cards |
| **Content** | Attributes used, exclusions, variants with SKU, price, image, availability, status |
| **States** | Not generated yet, duplicate SKU, no image, default, off |
| **Interaction** | Built from VariantAttributeSelector and VariantCombinationTable, see [product master data](./product-master-data/09-master-data-components.md) |
| **Responsive** | Cards with their own edit sheet |

### Custom Cake Option Editor

Seen on [CakeOptions](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeOptions).

|  |  |
|---|---|
| **Purpose** | Manage one custom cake question and its answers. Shares VariantOptionList with variant attributes |
| **Variants** | Choice, color, text, photo |
| **Content** | Name, description, type, limit, display, required, answers |
| **States** | Off, used by several, empty |
| **Interaction** | Names affected templates before saving |
| **Responsive** | List above, settings below |

### Inventory Status

Seen on [Inventory](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Inventory).

|  |  |
|---|---|
| **Purpose** | Is there enough |
| **Variants** | Badge with bar, badge only, large in details |
| **Content** | Quantity, unit, reorder level |
| **States** | เพียงพอ, ใกล้หมด, หมด |
| **Interaction** | Not interactive |
| **Responsive** | Badge and quantity only |

### Production Card

Seen on [ProductionBoard](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard).

|  |  |
|---|---|
| **Purpose** | One job on the board |
| **Variants** | Board, phone, late |
| **Content** | Finish time, product, category, priority, message, people, next action |
| **States** | Default, late, dragging, waiting for check, no one assigned |
| **Interaction** | Opens the job. Drag, button or menu moves it |
| **Responsive** | Button and menu only |

### Production Board

Seen on [ProductionBoard](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductionBoard).

|  |  |
|---|---|
| **Purpose** | All jobs by status |
| **Variants** | Five columns, one column |
| **Content** | Jobs, allowed moves, counts |
| **States** | Loading, empty column, moving, move refused |
| **Interaction** | Dims columns that are not allowed |
| **Responsive** | One column at a time |

### Delivery Card

Seen on [Delivery](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Delivery).

|  |  |
|---|---|
| **Purpose** | One stop or pickup |
| **Variants** | Delivery, pickup, failed |
| **Content** | Order, customer, area, driver, fee, status, next action |
| **States** | One per delivery status |
| **Interaction** | Opens details. Shows only the next step |
| **Responsive** | Icon and word tell delivery from pickup |

### Customer Summary

Seen on [OrderDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OrderDetail).

|  |  |
|---|---|
| **Purpose** | Who this is for |
| **Variants** | In order, in create order, in payments |
| **Content** | Name, phone, number of orders, tags, allergies |
| **States** | Default, walk-in, allergy |
| **Interaction** | Opens the customer. Call and copy |
| **Responsive** | Call first |
