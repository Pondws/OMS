# Design decisions

**Status:** design only, awaiting approval. No application code, style, dependency or setting has been changed.
Baseline: `Pondws/OMS`, default branch, latest commit 30 Nov 2026.

## 1. What exists today

| Area | Finding |
|---|---|
| Repository | `apps/admin` (Next.js 16.3, React 19) and `apps/api`. No storefront and no shared package. The root `package.json` has no workspaces. |
| UI stack | Tailwind CSS v4, shadcn/ui `base-nova` on **Base UI** (not Radix), lucide icons, TanStack Table and Query, React Hook Form with Zod, sonner, date-fns, dnd-kit. |
| Theme | Blue primary `#1669e6`, neutral grays, a `.dark` block with no way to switch it on. Noto Sans Thai. |
| Language | Thai interface with some English left in (Dashboard, Login, Setting, Log out). |
| Pages built | Login, product list and create, categories, tags, variants, inventory list with adjustment sheet. Dashboard is a placeholder. The menu links to `/user` and `/setting`, which don't exist. |

### Components to reuse

| Brief asks for | Already there | Action |
|---|---|---|
| Button, Input, Textarea, Select, Radio, Switch, Label, Avatar, Separator, Skeleton, Tooltip, Popover, Dropdown Menu, Calendar, Pagination | `components/ui/*` | Keep, restyle through tokens |
| PageHeader | `Header` | Extend; rename to avoid confusion with the top bar |
| DataTable, Pagination | `DataTable` | Keep; add loading, error and phone layouts |
| DateRangePicker | `DatePicker` | Keep; fix overflow on phones |
| ImageUploader, ReferenceImageUploader | `ImageUpload` | Keep; the second is a configuration of the first |
| ConfirmDialog | `ui/alert-dialog` | Compose |
| FormField | `ui/field`, plus labels built into `Input` | Choose one pattern: `ui/field` |
| Filters in a side panel | `SideSheet` | Keep |

**Primitives still to add from shadcn:** Checkbox, Badge, Dialog, Tabs. These need no new library, because they come from shadcn and Base UI.
**Needs approval before the dashboard is built:** a chart library for the dashboard and reports. shadcn Chart uses Recharts, which is not installed.

### Problems found

Checked by building the unmodified components with the new tokens and opening the inventory page against sample data.

| # | Problem | Where | Effect |
|---|---|---|---|
| 1 | The "ใกล้หมด" (running low) label is tied to `IN_STOCK`, not `LOW_STOCK` | `Inventory/inventory.columns.tsx:43` | 24 in stock is labelled running low; 3 in stock is not labelled |
| 2 | The menu arrow listens for a state name that Base UI doesn't use | `Sidebar/Sidebar.tsx:219` | The arrow never turns when a group opens |
| 3 | On a 390px phone the stock and sale status columns start off screen | `DataTable` | The two most important columns are hidden |
| 4 | The date filter runs past the page edge on phones | `DatePicker` | Broken margin |
| 5 | Button hover lightens the color to 80% | `ui/button.tsx` | White text would fall to 3.9:1 with the new primary, so hover must darken |
| 6 | The focus halo is 50% opaque | `ui/*` | 2.2:1 with the new primary; needs 3:1 |
| 7 | Input placeholders inherit a faded text color | `ui/input.tsx` | Hard to read |
| 8 | Status pills use stock greens, ambers and reds | Inventory, ProductVariant | They ignore the theme |
| 9 | `<html lang="en">` on a Thai interface | `app/layout.tsx` | Screen readers use the wrong pronunciation |
| 10 | The same pill, "CN" avatar and loading text are rewritten in several files | Various | Drift between screens |
| 11 | `npm ci` fails because the lock file is out of sync (npm 10) | `apps/admin` | Clean installs and CI can fail |
| 12 | Two drag and drop APIs, `@dnd-kit/core` and `@dnd-kit/react` | `ImageUpload`, `Sortable` | Two patterns for one job |

Problems 1, 2 and 11 are ordinary bugs and can be fixed now, without waiting for the redesign.

### Requirements the brief leaves open

| Topic | Why the interface needs it | Working assumption |
|---|---|---|
| Custom cake pricing | Decides whether the builder ends in "Add to cart" or "Request a quote" | Final in the builder. Assumed, see D-13 |
| Order, production and delivery statuses | Badges, timelines, board columns and filters all need one list | Proposed in [03-component-system.md](./03-component-system.md#status-lists) |
| Orders by phone, LINE or walk-in | Staff need a "Create order" page, which is not in the page list | Include it |
| Lead time and sold-out days | The calendar must explain why a date can't be chosen | Show the earliest date on product, cart and checkout |
| One cart, different lead times | A ready cake and a three day custom cake in one order | One date per order: the latest one wins |
| Payment method UI | The layout differs for a QR code, transfer slip and card | PromptPay QR and card; slip upload optional |
| Customer sign in, register, guest checkout | Account pages need a way in | Guest checkout allowed; add the sign in screens |
| Allergens | Buyers need to see them before ordering | A field on product pages and the kitchen card |
| Refund, cancel, change order | Order details needs these actions and confirmations | Include the UI |
| Kitchen and delivery printouts | Common in production work | Print layout for the production card |
| Ingredients | The app tracks product stock only; the brief lists ingredients | Separate tabs inside Inventory |

### Words to agree on

"Variant" currently means two things in the code and a third in the brief. The interface will use:

| Term | Meaning | In the code today |
|---|---|---|
| Option group | A question, such as Size | `ProductVariant` |
| Option value | An answer, such as 2 lb | `Variant` |
| Variant | One sellable combination with its own price and stock | `ProductSku` |
| Add-on | An extra with its own price, such as candles | None yet |

## 2. Decisions

Marked **Assumed** where the choice changes the brief or is costly to undo. The documents go ahead with the recommendation, so a different answer means a small, known edit.

### D-01 Storefront is a separate app — Assumed, please confirm
`apps/storefront` beside `apps/admin`, with tokens and primitives in `packages/ui`.
**Why:** it fits the repository you already have, keeps admin code out of the customer's download, and lets each side deploy alone.
**Cost:** npm workspaces must be set up and `components/ui` moved once. No new library.
**Alternative:** one app with two route groups, closer to the folder sketch in the brief. Less setup, but both sides ship together.

### D-02 One palette, two densities
Both apps share colors, type and shapes. Control height is a variable: 32px in the OMS (today's size), 44px in the storefront, and 44px in both on touch screens.
**Why:** staff scan dense tables with a mouse; customers tap with a thumb. One Button serves both.

### D-03 Secondary text follows the brief, `#74747A` — Replaced
A darker gray was proposed here. The brief's color is used instead, on white and surface. On muted and pastel grounds it doesn't reach 4.5:1, so those use `#58585F`. See D-O01 in [oms/DESIGN-DECISIONS.md](./oms/DESIGN-DECISIONS.md).

### D-04 Error red follows the brief, `#A63D3D` — Replaced
Another red was proposed here. The brief's color is used instead. It is close to the primary button, so destructive buttons use a red tint with an icon and a verb, never a solid fill. See D-O02 in [oms/DESIGN-DECISIONS.md](./oms/DESIGN-DECISIONS.md).

### D-05 Each pastel belongs to one product category
Pink is Fixed Cake, yellow is Custom Cake, peach is Set / Gift Set, sage is Bakery / Other, in both apps.
**Why:** it gives the pastels a job, which keeps them from becoming decoration. In the OMS they shrink to a small swatch beside the category name.

### D-06 Pastels never mean status
Status uses the semantic colors with an icon and a word. Categories use a swatch and plain text.
**Why:** sage next to success green, or yellow next to a warning, would otherwise be misread.

### D-07 Primary is for actions; a darker step is for links
`#A94360` works as a button with white text (5.74:1) but fails as text on pastels (3.68 to 4.49). Links use `#8F3650`, which passes everywhere (4.79 or better). The same color is the button hover.

### D-08 Control edges are darker than card edges
The brief's border `#EAE8E4` is 1.22:1, fine for dividers but too faint to show where an input is. Inputs, checkboxes and outlined option cards use `#8A8780` (3.58:1).

### D-09 Keep the type names, change their values
Sizes keep the names the project already uses, from `xs` to `5xl`, with line heights that fit Thai vowels and tone marks. The smallest size rises from 12 to 13px.
**Why:** existing screens improve without being redrawn, and there is no second set of names to learn.

### D-10 Light theme only for now
The `.dark` block is removed because nothing can switch it on and it would still be blue. Roles are separate from raw colors, so a dark theme can be added later in one file.

### D-11 Thai first
Thai copy, baht as `฿1,290`, and `lang="th"`. Layouts allow for about 30% longer English. Decimals show only when they aren't zero.

### D-12 Chart colors are their own set
Pastels are too pale for chart marks. Five deeper colors pass color blindness and contrast checks when used in order.

### D-13 Custom cake price is final in the builder — Assumed, please confirm
The builder ends in "เพิ่มลงตะกร้า". Reference photos are guidance and don't change the price.
**Why:** it is the shortest path to an order, and the brief lists "Add to Cart" and "Price Summary".
**If the shop must confirm first:** step 6 ends in "ขอใบเสนอราคา", the order status list gains two entries, and the OMS gains a quote review view. Nothing else changes.

### D-14 Fewer components than the brief lists
Names that differ only in content are merged. Seven product and cake selectors become `ProductOptionGroup`, and four status badges become `StatusBadge` with a list per feature.
**Why:** the brief asks for no empty wrappers and for something one developer can maintain. A fix to keyboard behavior or contrast then happens once. The full list is in [COMPONENT-INVENTORY.md](./COMPONENT-INVENTORY.md).

### D-15 The due date leads
OMS lists sort by due date, not by when the order was placed. The storefront shows the earliest date on cards, product pages and the cart.
**Why:** cakes are made for a day. Finding out at checkout that a date is impossible is the worst moment to learn it.

### D-16 Five page layouts for the OMS
List, Detail, Form, Board and Report cover every OMS page.
**Why:** staff learn one page and know the rest, and new pages start from a pattern.

### D-17 Features move gradually
New work goes in `features/`. Existing folders move when they are next worked on.
**Why:** a single large move would touch every import and deliver nothing visible.

### D-18 Design only until approval
The deliverable is Markdown. Values are written as tables, components as specifications and pages as text wireframes.
**Why:** the design can be questioned and changed cheaply while nothing depends on it.

### D-19 Undo first, confirm only when needed
Anything that can be reversed happens at once, with "เลิกทำ" for 5 seconds. Confirmations are kept for deleting, cancelling, refunds, permissions and losing typed work.
**Why:** staff move dozens of jobs a day. A question each time trains people to press yes without reading.

### D-20 Who can cancel, and until when — Assumed, please confirm
Customers can cancel until production starts. After that only an owner or manager can, with a reason.
**Why:** once a cake is being made, cancelling costs money. The change touches the status table in [12-interaction-specifications.md](./12-interaction-specifications.md#order) and one button on each side.

### D-21 Guests track orders but don't change them
Tracking needs an order number and phone number. Cancelling needs an account, or a call to the shop.
**Why:** both numbers appear on a delivery label, so they don't prove who is asking.

### D-22 Submit buttons stay active
Pressing "เพิ่มลงตะกร้า", "ถัดไป", "ชำระ" or "บันทึก" with something missing goes to the gap and explains it.
**Why:** a gray button says no without saying why.

### D-23 Details open beside the list when the work is short
Stock, jobs and order items open in a side sheet. Orders, products and customers open as pages.
**Why:** adjusting ten stock numbers shouldn't mean ten trips to another page, while an order needs the whole screen and its own address.

### D-24 One change moves the related statuses
Finishing the last job makes the order ready. Handing it over finishes the order. Each shows a message with undo or a dialog.
**Why:** the same fact shouldn't be entered twice. This describes what people see; how it is done is outside this design.

## 3. Consistency review

Checked by script across all documents, then by reading.

| Check | Result |
|---|---|
| All 60 shared and business components and 19 primitives in the brief are covered | Pass: 22 are merged into others, the rest exist under their own name or a listed rename |
| Every component has all six parts of its specification | Pass, 61 components |
| Every page has all nine parts, and a wireframe for desktop, tablet and phone | Pass, 36 OMS and 14 storefront pages |
| No application code or styling in the documents | Pass |
| Every page has a table of its controls, and every component has its interactions | Pass, 50 pages and 61 components |
| Every overlay says how it opens, what each control does and how it closes | Pass, 50 overlays |
| Every page can be reached, and every page leads on | Pass |
| Every flow has a wireflow | Pass, 34 flows in 16 wireflows |
| Every component named by a page exists | Pass |
| Every color in the documents is a token, or an old value shown for comparison | Pass |
| Text and background pairs meet AA | Pass for the pairs marked as approved in the matrix |
| The token values work with the current components | Pass, tried in a throwaway copy outside the project |
| A shared component package is possible | Pass, tried in the same kind of copy |

**Found and fixed during the review**

- `FulfillmentPicker`, `CakeMessageInput` and `ProductAddonSelector` belonged to the storefront, but the OMS needs them to create orders. They are now shared.
- `StatCard`, `ChartCard` and `CustomerInfoCard` were owned by one OMS feature but used by several. They moved to the admin's shared folder.
- `Stepper` was shared but has one user, the cake builder. It now lives there.

- Discount codes existed in the OMS, but customers had nowhere to type one. Cart and checkout now have the field.
- Invite and password links had no page to land on. Sign in has a state for setting a password.
- Order details had no path back from a failed delivery. The order now returns to "พร้อมส่งหรือรับ".

**Not checked:** real photos, real product names, screen readers, the storefront at any size. These need the actual screens.

## 4. Still to confirm

None of these block reading the documents. Each has a working assumption.

1. D-01: a separate storefront app.
2. D-13: final price in the custom cake builder.
3. D-20: who can cancel an order, and until when.
4. Everything marked open for the OMS, in [oms/DESIGN-DECISIONS.md](./oms/DESIGN-DECISIONS.md#open-please-decide).
5. Recharts as a new dependency, when the dashboard is built.
