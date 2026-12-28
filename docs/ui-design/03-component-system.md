# Component system

**Status:** proposed, Stage 3. Nothing is implemented. For a one line list with sources, see [COMPONENT-INVENTORY.md](./COMPONENT-INVENTORY.md).

## Layers

| Layer | What belongs here | Knows about | Lives in |
|---|---|---|---|
| 1. Primitives | shadcn/ui on Base UI | Tokens only | `packages/ui/src/ui` |
| 2. Shared | Patterns used across both apps or many features | Primitives | `packages/ui/src/shared` |
| 3. Business | Cake shop ideas: options, orders, production | Layers 1 and 2 | `packages/ui/src/{product,order,fulfillment}` when both apps need it, otherwise the feature folder of one app |

`packages/ui` starts when the storefront does. Until then the same folders sit in `apps/admin/src/components`. See [08-frontend-architecture.md](./08-frontend-architecture.md).

## Rules

1. **A component must do something.** It owns layout, states, behavior or a rule. A renamed `div` or a fixed prop is not a component.
2. **Configure before creating.** The brief lists seven selectors for product and cake options. They ask the same question with different pictures, so they are one component with four displays.
3. **Data comes in by props.** Layers 1 to 3 never fetch. The feature's page component fetches and passes data down.
4. **Name variants by purpose** (`destructive`), not looks (`red`).
5. **Every control sits in `FormField`.** `Input` and `Autocomplete` draw their own labels today; that moves out so labels look and behave the same.
6. **Money arrives as a string or number and is shown by `PriceDisplay`.** Nothing else formats baht.
7. **Text shown to people is a prop or a constant,** never fixed inside `packages/ui`.

## Shared states

Every component follows these unless its entry says otherwise. Values are in [02-design-tokens.md](./02-design-tokens.md).

| State | Looks like | Announced as |
|---|---|---|
| Hover | `accent` fill, or `primary-hover` on solid buttons | Nothing |
| Focus | 2px `ring` outline with a 2px gap, keyboard only | Name, role and state |
| Active | `primary-active` on solid buttons | Nothing |
| Selected | `selected` fill, 2px `selected-border`, check mark | Selected or checked |
| Disabled | 50% opacity and a reason nearby | Unavailable, with the reason |
| Loading | Skeleton for content, spinner for buttons | Busy |
| Error | `destructive` edge, icon and message | Invalid, with the message |

## Layer 1: primitives

| Primitive | Action | Source | Change |
|---|---|---|---|
| Button | Keep | `ui/button` | Add darker hover, solid focus ring, height from the density tokens, a `loading` prop |
| Input | Change | `ui/input` | Height from tokens; placeholder uses `muted-foreground`; label moves to `FormField` |
| Textarea | Keep | `ui/textarea` | Radius and placeholder from tokens |
| Select | Keep | `ui/select`, `Select` | Height from tokens |
| Checkbox | Add | shadcn | Tokens only |
| Radio | Keep | `ui/radio-group` | Tokens only |
| Switch | Keep | `ui/switch` | Only for settings that apply at once |
| Label | Keep | `ui/label` | Line height from tokens, never 1.0 |
| Badge | Add | shadcn | Base for `StatusBadge` and `FilterChip` |
| Avatar | Keep | `ui/avatar` | Use real initials, not "CN" |
| Separator | Keep | `ui/separator` | Tokens only |
| Skeleton | Keep | `ui/skeleton` | Tokens only |
| Spinner | Keep | `ui/spinner` | Tokens only |
| Tooltip | Keep | `ui/tooltip` | Never the only place for information |
| Popover | Keep | `ui/popover` | Tokens only |
| Dialog | Add | shadcn | Bottom sheet on phones |
| AlertDialog | Keep | `ui/alert-dialog` | Used through `ConfirmDialog` |
| Sheet | Keep | `ui/sheet` | Used through `SideSheet` |
| DropdownMenu | Keep | `ui/dropdown-menu` | Tokens only |
| Tabs | Add | shadcn | Scroll sideways on phones |
| Calendar | Keep | `ui/calendar` | Thai locale |
| Pagination | Keep | `ui/pagination` | Used inside `DataTable` |
| Combobox | Keep | `ui/combobox` | Used through `Autocomplete` |
| Field | Keep | `ui/field` | Used through `FormField` |
| InputGroup | Keep | `ui/input-group` | Tokens only |
| Breadcrumb | Keep | `ui/breadcrumb` | Used through `PageHeader` |
| Card | Keep | `ui/card` | Tokens only |
| Collapsible | Keep | `ui/collapsible` | Tokens only |
| Table | Keep | `ui/table` | Used through `DataTable` |

## Component hierarchy

What sits inside what, on the pages that combine the most parts.

```text
OMS shell
├─ AppSidebar
│  └─ navigation groups, Avatar, DropdownMenu
└─ Main
   ├─ AppTopBar ─ SearchInput, Button
   └─ Order details
      ├─ PageHeader ─ Breadcrumb, StatusBadge ×2, Button, DropdownMenu
      ├─ CardBody "Items"
      │  └─ OrderItemCard (repeats)
      │     ├─ ProductImage, CategoryLabel, PriceDisplay
      │     └─ CustomizationSummary ─ ImageGallery
      ├─ CardBody "Payment" ─ PriceSummary, PaymentHistory
      ├─ CustomerInfoCard
      └─ Timeline
```

```text
Production board
├─ PageHeader ─ Tabs, FilterBar
└─ ProductionBoard
   └─ Stage column (five)
      └─ ProductionCard (repeats)
         ├─ CategoryLabel, StatusBadge
         ├─ CustomizationSummary (kitchen)
         ├─ StaffAssignment ─ Avatar, Autocomplete
         └─ DropdownMenu "Move to"
```

```text
Custom cake builder
├─ StoreHeader
├─ Stepper
├─ Step
│  ├─ ProductOptionGroup (one or two)
│  │  └─ ProductOptionItem (repeats) ─ PriceDisplay
│  ├─ ImageUpload            step 4
│  ├─ CakeMessageInput       step 5
│  └─ CustomizationSummary   step 6
├─ CakePreview
├─ PriceSummary
└─ StickyActionBar           phone and tablet
```

```text
Checkout
├─ StoreHeader (checkout)
├─ Section, five times
│  ├─ FormField ─ Input, Select
│  └─ FulfillmentPicker ─ Radio, Calendar, time slots
├─ OrderSummary
│  ├─ OrderItemCard (summary)
│  └─ PriceSummary ─ PriceDisplay
└─ StickyActionBar           phone and tablet
```

## Visual specifications

Sizes are OMS, then storefront. One value means both. Color names are tokens.

| Component | Height | Padding | Corners | Type | Color |
|---|---|---|---|---|---|
| Button | 32, 44px | 10, 18px sides | 6, 10px | Label | `primary` with `primary-foreground` |
| Button, large | 40, 48px | 12, 20px sides | 6, 10px | Label | Same |
| Input, Select | 32, 44px | 10, 12px sides | 6, 10px | Body; 16px on phones | `background`, `input` edge |
| Checkbox, Radio | 16, 20px, in a row of 32, 44px | 8px to the label | 4px; round | Body | `input` edge; `primary` when on |
| StatusBadge | 24px | 8px sides, 4px to the icon | 6px | Label, 14px icon | Tone on its tint |
| CategoryLabel | 22px | None, 6px to the swatch | 4px swatch, 14px wide | Body | `foreground`; swatch is the pastel with a 1px dark edge at 25% |
| FilterChip | 28, 36px | 10, 14px sides | Round | Label | `border` edge; `selected` when on |
| CardBody | Content | 24px; 16px on phones | 10px | Card heading | `card`, `border` edge, no shadow |
| Table row | 52px with a photo, 40px without | 8px sides | None | Body | `border` line; `accent` on hover |
| Table head | 40px | 8px sides | None | Label | `muted` |
| ProductCard | Photo 1:1, then content | 12px under the photo, 4px between lines | 10px | Card heading, Body | No edge; small shadow on hover |
| ProductOptionItem, card | At least 64px | 12px by 14px | 10px | Card heading, Helper | `input` edge; `selected` with a 2px edge |
| ProductOptionItem, swatch | 44px circle, name below | 8px between | Round | Helper | 1px dark edge at 25%; 2px ring when selected |
| ProductOptionItem, image | Photo 1:1, then name | 8px | 10px | Label | Same as card |
| ProductionCard | Content, about 140px | 12px | 10px | Time 600, Body | `card`; late time in `destructive` with an icon |
| StatCard | About 104px | 16px | 10px | Figure 24/34, 600 | `card`; `warning-soft` when it needs attention |
| Dialog | Content, at most 85% of the screen | 24px | 14px | Section heading | `popover`, large shadow; 50% dark layer behind |
| SideSheet | Full | 20px | None | Card heading | `popover`, large shadow |
| StickyActionBar | 64px and the safe area | 12px by 16px | None | Price 600 | `background`, `border` line on top, medium shadow |
| Toast | At least 48px | 12px by 16px | 10px | Body | `popover`, tone icon |

### Button

| Variant | Use |
|---|---|
| `default` | The one main action in a view |
| `outline` | Other actions |
| `ghost` | Actions in rows and toolbars |
| `destructive` | Red tint with an icon and a verb. Never beside `default` in the same group without a gap |
| `link` | Actions inside text; uses the `link` color |

Sizes `sm`, `default`, `lg` and `icon` take their height from the density tokens. The `xs` sizes stay for dense OMS tables with a mouse only.

## Status lists

One `StatusBadge` draws every status. Each feature exports a list of label, tone and icon (lucide names). These are words for the interface, **not a database schema**; match them to your real values when those exist.

**`ORDER_STATUS`** (order)

| Label | Tone | Icon |
|---|---|---|
| รอชำระเงิน | warning | `clock` |
| ยืนยันแล้ว | info | `check` |
| กำลังผลิต | info | `chef-hat` |
| พร้อมส่งหรือรับ | success | `package-check` |
| กำลังจัดส่ง | info | `truck` |
| สำเร็จ | success | `circle-check` |
| ยกเลิก | destructive | `x` |

**`PAYMENT_STATUS`** (payment)

| Label | Tone | Icon |
|---|---|---|
| ยังไม่ชำระ | warning | `clock` |
| รอตรวจสลิป | warning | `receipt` |
| ชำระแล้ว | success | `check` |
| คืนเงินแล้ว | neutral | `undo-2` |

**`PRODUCTION_STATUS`** (production job)

| Label | Tone | Icon |
|---|---|---|
| รอคิว | neutral | `list` |
| กำลังอบ | info | `flame` |
| กำลังแต่ง | info | `brush` |
| ตรวจงาน | warning | `eye` |
| เสร็จแล้ว | success | `check` |

**`DELIVERY_STATUS`** (delivery)

| Label | Tone | Icon |
|---|---|---|
| รอจัดส่ง | neutral | `clock` |
| กำลังจัดส่ง | info | `truck` |
| ส่งแล้ว | success | `check` |
| ส่งไม่สำเร็จ | destructive | `triangle-alert` |

**`PICKUP_STATUS`** (pickup)

| Label | Tone | Icon |
|---|---|---|
| รอเตรียม | neutral | `clock` |
| พร้อมรับ | info | `store` |
| รับแล้ว | success | `check` |
| ไม่มารับ | destructive | `triangle-alert` |

**`STOCK_STATUS`** (stock)

| Label | Tone | Icon |
|---|---|---|
| มีสินค้า | success | `check` |
| ใกล้หมด | warning | `triangle-alert` |
| หมด | destructive | `x` |

**`ACTIVE_STATUS`** (on or off)

| Label | Tone | Icon |
|---|---|---|
| เปิดใช้งาน | success | `check` |
| ปิดใช้งาน | neutral | `minus` |

Order status and payment status are separate badges. An order can be in production with a balance still due.

## Layers 2 and 3: specifications

Each entry lists responsibility, props, variants, states, responsive behavior and reuse. Props show the intent; final types come with the code.

### Shared

#### PageHeader

Page title, breadcrumbs, page actions and an optional filter row.

- **Where:** `packages/ui/src/shared`. Rename, from `Header`
- **Props:** `title: string`, `routes?: {name, path}[]`, `actionButton?: ReactNode`, `filterBox?: ReactNode`, `status?: ReactNode`
- **Variants:** With or without breadcrumbs; with or without filters
- **States:** Default; title skeleton while a record loads
- **Responsive:** Phone: breadcrumbs shrink to a back link, one primary action stays, the rest go into a "more" menu
- **Used by:** OMS: 35 pages

#### SectionHeader

Heading row inside a page: title, short text and one link.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `title: string`, `description?: string`, `action?: ReactNode`, `as?: "h2" | "h3"`
- **Variants:** Storefront size, OMS size (from density)
- **States:** Default
- **Responsive:** Phone: the action moves below the text when it does not fit
- **Used by:** storefront: Home

#### CardBody

Titled card that groups one subject on a form or detail page.

- **Where:** `packages/ui/src/shared`. Keep, from `CardBody`
- **Props:** `title?`, `description?`, `action?`, `children` (all `ReactNode`)
- **Variants:** With or without header; collapsible (new)
- **States:** Default; loading
- **Responsive:** Phone: padding drops from 24 to 16px; collapsible on long forms
- **Used by:** OMS: 11 pages; storefront: 2 pages

#### SearchInput

Search field with icon, clear button and delayed change.

- **Where:** `packages/ui/src/shared`. Add. Built on `ui/input-group`
- **Props:** `value: string`, `onChange(value)`, `placeholder: string`, `label: string`, `delay?: number`
- **Variants:** Inline; full width
- **States:** Empty, filled, searching
- **Responsive:** Phone: full width; in the store header it opens a full screen search
- **Used by:** OMS: 12 pages; storefront: Product listing

#### FilterBar

Lays out filters, shows the active ones as chips, and clears them.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `children`, `active: {key, label}[]`, `onRemove(key)`, `onClear()`, `resultCount?: number`
- **Variants:** Row (OMS), side column (storefront)
- **States:** None active; some active
- **Responsive:** Phone: one "Filter (2)" button opens a bottom sheet with an Apply button
- **Used by:** OMS: 8 pages; storefront: Product listing

#### FilterChip

One filter shown as a chip, either to switch on or to remove.

- **Where:** `packages/ui/src/shared`. Add. Built on `ui/badge`
- **Props:** `label: string`, `selected?: boolean`, `onToggle?()`, `onRemove?()`, `count?: number`
- **Variants:** Toggle; removable
- **States:** Default, hover, focus, selected, disabled
- **Responsive:** Phone: chips scroll sideways in one row
- **Used by:** OMS: 5 pages; storefront: 3 pages

#### DataTable

Server-driven table with paging, row click and states.

- **Where:** `packages/ui/src/shared`. Extend, from `DataTable`
- **Props:** Existing props, plus `sort?`, `onSortChange?`, `error?: ReactNode`, `empty?: ReactNode`, `renderCard?(row)`, `selection?`
- **Variants:** Table; cards on phones when `renderCard` is given
- **States:** Loading skeleton rows, refreshing (dimmed), empty, no match, error, row selected
- **Responsive:** Phone: `renderCard` list. Without it, the table scrolls sideways and keeps the first column in place
- **Used by:** OMS: 14 pages

#### FormTable

Editable rows inside a form, such as prices per variant.

- **Where:** `packages/ui/src/shared`. Keep, from `FormTable`
- **Props:** `columns`, `data`, `getRowId`, `rowClassName?`, `emptyText?`
- **Variants:** One
- **States:** Default, row error, empty
- **Responsive:** Phone: scrolls sideways with the first column in place
- **Used by:** OMS: 3 pages

#### FormField

Label, required or optional mark, help text and error for any control.

- **Where:** `packages/ui/src/shared`. Consolidate, from `ui/field`, and labels built into `Input` and `Autocomplete`
- **Props:** `label: string`, `required?: boolean`, `help?: string`, `error?: string`, `children`
- **Variants:** Stacked; inline for switches
- **States:** Default, error, disabled
- **Responsive:** Always stacked on phones
- **Used by:** OMS: 11 pages; storefront: 5 pages

#### Autocomplete

Searchable picker for long or server-loaded lists.

- **Where:** `packages/ui/src/shared`. Keep, from `Autocomplete`
- **Props:** `options` (array or loader), `multiple?`, `value`, `onChange`, `clearable?`, `error?`, `helperText?`
- **Variants:** Single; multiple with chips
- **States:** Loading, empty, error, disabled
- **Responsive:** Phone: list opens as a bottom sheet
- **Used by:** OMS: 4 pages

#### DateRangePicker

Choose a start and end date, with presets.

- **Where:** `packages/ui/src/shared`. Rename, from `DatePicker`
- **Props:** Existing props, plus `presets?: {label, range}[]`
- **Variants:** With or without date type
- **States:** Empty, partial, complete, invalid
- **Responsive:** Phone: one month in a bottom sheet, full width (fixes the current overflow)
- **Used by:** OMS: 8 pages

#### ImageUpload

Pick, preview, remove and reorder images.

- **Where:** `packages/ui/src/shared`. Keep, from `ImageUpload`
- **Props:** Existing props (`value`, `onSelect`, `onRemove?`, `onReorder?`, `multiple?`, `maxFiles?`, `uploading?`, `error?`, `hint?`)
- **Variants:** Single; gallery
- **States:** Empty, dragging, uploading, error, full, disabled
- **Responsive:** Phone: tiles are 96px; the picker offers camera and photo library; move buttons sit beside dragging
- **Used by:** OMS: 5 pages; storefront: Custom cake builder

#### ImageGallery

Show several images of one thing, with thumbnails and full screen view.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `images: {url, alt}[]`, `fallback?: ReactNode`, `initialIndex?: number`
- **Variants:** Product (large); compact (OMS)
- **States:** Loading, single image, no image, image error
- **Responsive:** Phone: swipe with a "2 of 5" count; desktop: thumbnails beside the image
- **Used by:** OMS: 3 pages; storefront: 2 pages

#### PriceDisplay

Format baht the same way everywhere.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `amount: string | number`, `compareAt?`, `from?: boolean`, `prefix?: "+"`, `size?: "sm" | "md" | "lg"`
- **Variants:** Plain, sale, "from", added price
- **States:** Default; updating (announced politely)
- **Responsive:** Never wraps
- **Used by:** OMS: 3 pages; storefront: 2 pages

#### PriceSummary

Price lines and a total.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `lines: {label, amount, tone?}[]`, `total`, `note?: string`, `paid?`, `balance?`
- **Variants:** Order; with payment balance
- **States:** Default, recalculating, error
- **Responsive:** Phone: collapses to a total row that opens the lines
- **Used by:** OMS: 2 pages; storefront: 5 pages

#### StatusBadge

Show one status as tint, icon and word.

- **Where:** `packages/ui/src/shared`. Add. Pills rewritten in Inventory, ProductTag, ProductVariant
- **Props:** `status: {label, tone, icon}`, `size?: "sm" | "md"`
- **Variants:** Tone: success, warning, destructive, info, neutral
- **States:** Default
- **Responsive:** Never shortens the word
- **Used by:** OMS: 18 pages; storefront: 4 pages

#### CategoryLabel

Show one of the four product categories as swatch and text.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `category: "fixed" | "custom" | "set" | "bakery"`
- **Variants:** Inline; tile (storefront)
- **States:** Default
- **Responsive:** Same at every size
- **Used by:** OMS: 7 pages; storefront: 2 pages

#### Timeline

Steps or events in order, with time and person.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `events: {title, time?, by?, note?, state}[]`, `compact?`
- **Variants:** Progress (customer); history (staff)
- **States:** Done, current, upcoming, failed
- **Responsive:** Always vertical on phones; progress may be horizontal on desktop
- **Used by:** OMS: 3 pages; storefront: 3 pages

#### QuantityStepper

Change a whole number with minus and plus.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `value`, `onChange`, `min?`, `max?`, `label`
- **Variants:** One
- **States:** Default, at minimum, at maximum, updating
- **Responsive:** 44px buttons on touch screens
- **Used by:** OMS: 3 pages; storefront: 2 pages

#### EmptyState

Say what is missing and offer the next step.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `title`, `description?`, `action?`, `icon?`
- **Variants:** Page; inside a card or table
- **States:** First use; no match
- **Responsive:** Centered, at most 360px wide
- **Used by:** OMS: every page; storefront: every page

#### ErrorState

Say what failed, what is safe, and offer a retry.

- **Where:** `packages/ui/src/shared`. Add. Error text in `AuthGuard`, `InventorySheet`
- **Props:** `title`, `description?`, `onRetry?`, `action?`
- **Variants:** Page; inline
- **States:** Default, retrying
- **Responsive:** Same layout
- **Used by:** OMS: every page; storefront: every page

#### LoadingState

Full page wait before any layout is known.

- **Where:** `packages/ui/src/shared`. Extend, from `Loading`
- **Props:** `label?: string`
- **Variants:** One
- **States:** Loading; slow (after 8 seconds adds text)
- **Responsive:** Same layout. Use skeletons inside pages instead
- **Used by:** OMS: app start

#### ConfirmDialog

Ask before something hard to undo.

- **Where:** `packages/ui/src/shared`. Add. Built on `ui/alert-dialog`
- **Props:** `title`, `description`, `confirmLabel`, `tone?: "default" | "destructive"`, `onConfirm()`, `reason?: boolean`
- **Variants:** Default, destructive, with reason
- **States:** Open, working, failed
- **Responsive:** Phone: bottom sheet with stacked buttons
- **Used by:** OMS: 10 pages; storefront: 4 pages

#### SideSheet

Open a record or a set of filters without leaving the page.

- **Where:** `packages/ui/src/shared`. Keep, from `SideSheet`
- **Props:** Existing props (`open`, `onOpenChange`, `title`, `media?`, `meta?`, `footer?`, `size?`, `modal?`)
- **Variants:** sm, md, lg, xl; modal or not
- **States:** Loading, ready, error
- **Responsive:** Phone: full height sheet, always modal
- **Used by:** OMS: 3 pages; storefront: 2 pages

#### SortableList

Reorder rows.

- **Where:** `packages/ui/src/shared`. Extend, from `Sortable`
- **Props:** `items`, `getId`, `onMove`, `renderItem`
- **Variants:** One
- **States:** Idle, dragging, disabled
- **Responsive:** Adds "move up" and "move down" buttons so dragging is never required
- **Used by:** OMS: 3 pages

#### StickyActionBar

Keep the main action and its total in view.

- **Where:** `packages/ui/src/shared`. Add
- **Props:** `children`, `summary?: ReactNode`
- **Variants:** Bottom of the screen; bottom of a form
- **States:** Default, working, error
- **Responsive:** Phone and tablet: fixed, respects the safe area. Desktop: in the normal flow
- **Used by:** OMS: 7 pages; storefront: 5 pages

### Custom cake

#### Stepper

Show progress through numbered steps and allow going back.

- **Where:** `apps/storefront/src/features/custom-cake`. Add
- **Props:** `steps: {id, label, state}[]`, `current`, `onSelect(id)`
- **Variants:** Numbered; compact
- **States:** Done, current, upcoming, error
- **Responsive:** Phone: "Step 3 of 6" with a bar; full list on desktop
- **Used by:** storefront: Custom cake builder

#### CakeMessageInput

Text to write on the cake, with a count that treats Thai marks correctly.

- **Where:** `packages/ui/src/product`. Add
- **Props:** `value`, `onChange`, `maxLength`, `placement?`, `error?`
- **Variants:** One
- **States:** Empty, filled, near limit, over limit
- **Responsive:** Full width
- **Used by:** OMS: Create order; storefront: 3 pages

#### CakePreview

Simple drawing of the cake that follows the choices.

- **Where:** `apps/storefront/src/features/custom-cake`. Add
- **Props:** `size`, `cream`, `color`, `message?`
- **Variants:** Large; small (sticky)
- **States:** Default choices; chosen
- **Responsive:** Phone: small, above the step; desktop: large, stays in view
- **Used by:** storefront: Custom cake builder

#### CustomizationSummary

List every choice on a customized item, in the same order everywhere.

- **Where:** `packages/ui/src/product`. Add
- **Props:** `groups: {label, values: {name, priceDelta?}[]}[]`, `message?`, `images?`, `onEdit?(groupId)`, `dense?`
- **Variants:** Full, dense (cart, table), kitchen (no prices)
- **States:** Complete, missing choices
- **Responsive:** Phone: dense version opens on tap
- **Used by:** OMS: 3 pages; storefront: 3 pages

### Product

#### ProductImage

Square product photo with a category colored fallback.

- **Where:** `packages/ui/src/product`. Add
- **Props:** `src?`, `alt`, `category`, `size`
- **Variants:** Thumb, card, full
- **States:** Loading, loaded, missing
- **Responsive:** Serves a size that fits the column
- **Used by:** OMS: 3 pages; storefront: Set detail

#### ProductOptionGroup

Ask one question about a product and show its answers.

- **Where:** `packages/ui/src/product`. Add. Replaces seven selectors, see "Merged"
- **Props:** `label`, `options: ProductOptionValue[]`, `value`, `onChange`, `required?`, `multiple?`, `max?`, `display: "card" | "chip" | "swatch" | "image"`, `error?`
- **Variants:** Card, chip, swatch, image; single or multiple
- **States:** Unanswered, answered, limit reached, error, disabled
- **Responsive:** Card: 1 column on phones, 2 from tablet. Swatch and chip wrap. Image: 2 columns, then 4
- **Used by:** OMS: 4 pages; storefront: 3 pages

#### ProductOptionItem

One answer inside a group: name, detail, added price, availability.

- **Where:** `packages/ui/src/product`. Add
- **Props:** `option: {id, label, description?, priceDelta?, image?, colorHex?, unavailableReason?}`, `selected`, `display`
- **Variants:** Same four displays
- **States:** Default, hover, focus, selected (edge, tint and check), unavailable with reason
- **Responsive:** At least 44px tall
- **Used by:** storefront: 2 pages

#### ProductCard

Product summary that links to its page.

- **Where:** `apps/storefront/src/features/catalog`. Add. Also covers ProductSetCard
- **Props:** `product: {name, href, image, category, price, compareAt?, setCount?, earliestDate?, soldOut?}`
- **Variants:** Standard; set ("4 items"); compact
- **States:** Default, hover, focus, sold out
- **Responsive:** Phone: 2 per row, name limited to 2 lines, no hover-only content
- **Used by:** storefront: 2 pages

#### ProductGrid

Lay out product cards with their loading and empty states.

- **Where:** `apps/storefront/src/features/catalog`. Add
- **Props:** `products`, `loading?`, `empty?`, `skeletonCount?`
- **Variants:** Grid; sideways row (home)
- **States:** Loading, empty, loading more, error
- **Responsive:** 2, 3, then 4 columns; 1 below 360px
- **Used by:** storefront: 3 pages

#### ProductAddonSelector

Optional extras with a quantity, such as candles.

- **Where:** `packages/ui/src/product`. Add
- **Props:** `addons: {id, label, price, image?, max}[]`, `value: Record<id, number>`, `onChange`
- **Variants:** List
- **States:** None chosen, chosen, at maximum, sold out
- **Responsive:** One column list at every size
- **Used by:** OMS: Create order; storefront: 2 pages

### Order

#### OrderItemCard

One line of an order or cart: photo, name, choices, quantity, price.

- **Where:** `packages/ui/src/order`. Add
- **Props:** `item`, `mode: "cart" | "summary" | "staff"`, `onQuantityChange?`, `onEdit?`, `onRemove?`
- **Variants:** Cart, summary, staff
- **States:** Default, updating, no longer available, price changed
- **Responsive:** Phone: price and quantity move under the name
- **Used by:** OMS: 2 pages; storefront: 3 pages

#### OrderSummary

Items and price together.

- **Where:** `packages/ui/src/order`. Add
- **Props:** `items`, `price: PriceSummary props`, `fulfillment?`
- **Variants:** Checkout; confirmation
- **States:** Loading, ready, changed
- **Responsive:** Phone: collapsed at the top of checkout; desktop: stays in view at the side
- **Used by:** OMS: Create order; storefront: 2 pages

#### OrderCard

One order in a list, for customers and for staff on phones.

- **Where:** `packages/ui/src/order`. Add
- **Props:** `order: {number, date, status, total, itemSummary, thumbnails}`, `href`, `mode`
- **Variants:** Customer; staff
- **States:** Default, hover, focus
- **Responsive:** Full width; the whole card is one link
- **Used by:** OMS: 2 pages; storefront: Order history

#### OrderTable

Order columns, filters and row actions.

- **Where:** `apps/admin/src/features/orders`. Add. Composes `DataTable`
- **Props:** `filters`, `onFiltersChange`, `view?: string`
- **Variants:** Full page; inside a customer profile
- **States:** From `DataTable`
- **Responsive:** Phone: `OrderCard` list
- **Used by:** OMS: 2 pages

#### PaymentHistory

Each payment or refund with method, time and proof.

- **Where:** `apps/admin/src/features/orders`. Add
- **Props:** `entries: {type, method, amount, time, status, proofUrl?}[]`, `onReview?(id)`
- **Variants:** Read only; with slip review
- **States:** Empty, waiting for review, paid, refunded, failed
- **Responsive:** Phone: rows become stacked cards
- **Used by:** OMS: Order details

#### CustomerInfoCard

Who the customer is and how to reach them.

- **Where:** `apps/admin/src/components/shared`. Add
- **Props:** `customer: {name, phone, email?, lineId?, note?, orderCount}`, `href?`
- **Variants:** Full; compact
- **States:** Loading, ready, guest
- **Responsive:** Phone: call and copy buttons are full size
- **Used by:** OMS: 3 pages

### Delivery and pickup

#### FulfillmentPicker

Choose delivery or pickup, then a date and time slot.

- **Where:** `packages/ui/src/fulfillment`. Add
- **Props:** `method`, `date`, `slot`, `availability`, `earliestDate`, `onChange`, `error?`
- **Variants:** Full (checkout); date only (product page)
- **States:** Loading dates, date full, closed, slot full, no slots, error
- **Responsive:** Phone: calendar in the page, slots as 2 columns
- **Used by:** OMS: Create order; storefront: Checkout

#### DeliveryCard

One stop: time, order, person, place and next action.

- **Where:** `apps/admin/src/features/delivery`. Add
- **Props:** `stop: {type, slot, order, customer, address?, driver?, status}`, `onAdvance()`
- **Variants:** Delivery; pickup
- **States:** Default, late, done, failed
- **Responsive:** Phone: the next action is a full width button
- **Used by:** OMS: 3 pages

#### FulfillmentSchedule

Deliveries and pickups grouped by time slot for one day.

- **Where:** `apps/admin/src/features/delivery`. Add. Covers DeliverySchedule and PickupSchedule
- **Props:** `date`, `type: "all" | "delivery" | "pickup"`, `stops`, `onDateChange`
- **Variants:** Delivery, pickup, both
- **States:** Loading, empty day, ready
- **Responsive:** Phone: one column by time; desktop: two columns side by side
- **Used by:** OMS: Delivery and pickup schedule

### Inventory

#### InventoryTable

Stock list for products or ingredients.

- **Where:** `apps/admin/src/features/inventory`. Extend, from `InventoryTable`
- **Props:** `kind: "product" | "ingredient"`, `filters`
- **Variants:** Product, ingredient
- **States:** From `DataTable`
- **Responsive:** Phone: card with name, amount and status
- **Used by:** OMS: 2 pages

#### StockLevelIndicator

Amount left against the reorder point.

- **Where:** `apps/admin/src/features/inventory`. Add
- **Props:** `stock`, `reorderPoint`, `unit`, `max?`
- **Variants:** Bar with number; number only
- **States:** In stock, low, out
- **Responsive:** Number only on phones
- **Used by:** OMS: 3 pages

#### StockMovementList

What changed in stock, when, why and by whom.

- **Where:** `apps/admin/src/features/inventory`. Rename, from `InventoryHistory`
- **Props:** `movements`, `onLoadMore?`
- **Variants:** Inside a sheet; full page
- **States:** Loading, empty, ready
- **Responsive:** Same list
- **Used by:** OMS: 2 pages

#### StockAdjustForm

Receive, write off or recount stock, showing the result before saving.

- **Where:** `apps/admin/src/features/inventory`. Rename, from `InventoryAdjustForm`
- **Props:** `item`, `onSaved()`
- **Variants:** Receive, damaged, count
- **States:** Default, invalid, saving, saved
- **Responsive:** Phone: number keypad; save stays at the bottom
- **Used by:** OMS: 2 pages

### Production

#### ProductionBoard

Jobs by stage for one day.

- **Where:** `apps/admin/src/features/production`. Add
- **Props:** `date`, `jobs`, `onMove(jobId, stage)`, `filters`
- **Variants:** By stage
- **States:** Loading, empty, moving, move failed
- **Responsive:** Phone: one stage at a time with tabs; tablet: columns scroll sideways
- **Used by:** OMS: Production board

#### ProductionCard

One cake to make: due time, choices, message, people.

- **Where:** `apps/admin/src/features/production`. Add
- **Props:** `job`, `onOpen()`, `onMove(stage)`
- **Variants:** Board; calendar (dense)
- **States:** Default, late, blocked, done, dragging
- **Responsive:** Full width on phones, with a stage menu
- **Used by:** OMS: 2 pages

#### ProductionCalendar

Workload per day, to spot full days early.

- **Where:** `apps/admin/src/features/production`. Add. Built on `ui/calendar`
- **Props:** `month`, `days: {date, jobs, capacity}[]`, `onSelectDay`
- **Variants:** Month, week
- **States:** Loading, near full, full, closed
- **Responsive:** Phone: a list of days for one week
- **Used by:** OMS: Production calendar

#### ProductionTaskList

Checklist of steps for one job.

- **Where:** `apps/admin/src/features/production`. Add. Covers ProductionTaskCard
- **Props:** `tasks: {id, label, done, assignee?}[]`, `onToggle(id)`
- **Variants:** In details; "my tasks" grouped by job
- **States:** Open, done, saving, failed
- **Responsive:** 44px rows
- **Used by:** OMS: 3 pages

#### StaffAssignment

Pick who does the job and show their load that day.

- **Where:** `apps/admin/src/features/production`. Add. Composes `Autocomplete`
- **Props:** `value: staffId[]`, `staff: {id, name, load}[]`, `onChange`
- **Variants:** Inline avatars; picker
- **States:** Nobody assigned, assigned, saving
- **Responsive:** Phone: picker opens as a sheet
- **Used by:** OMS: 2 pages

### Insight

#### StatCard

One key figure, its change and a link to the detail.

- **Where:** `apps/admin/src/components/shared`. Add
- **Props:** `label`, `value`, `change?: {amount, period}`, `href?`, `tone?`
- **Variants:** Plain; needs attention
- **States:** Loading, ready, no data
- **Responsive:** 2 per row on phones, 4 on desktop
- **Used by:** OMS: 7 pages

#### ChartCard

Chart with title, range and a table version.

- **Where:** `apps/admin/src/components/shared`. Add
- **Props:** `title`, `description?`, `data`, `kind: "line" | "bar"`, `unit`
- **Variants:** Line, bar
- **States:** Loading, empty range, error, ready
- **Responsive:** Phone: fewer axis labels; 220px tall
- **Used by:** OMS: 5 pages

### Layout

#### AppSidebar

OMS navigation in groups, and the account menu.

- **Where:** `apps/admin/src/components/layout`. Extend, from `Sidebar`
- **Props:** `groups: NavGroup[]`, `user`
- **Variants:** Open, icons, drawer
- **States:** Current page, count badge
- **Responsive:** Drawer on phones, icons on tablets
- **Used by:** OMS: every page

#### AppTopBar

Sidebar button, global search, alerts and "create order".

- **Where:** `apps/admin/src/components/layout`. Add. The bare sidebar button in the protected layout
- **Props:** `onSearch`, `alerts`
- **Variants:** One
- **States:** Default; alerts waiting
- **Responsive:** Phone: search becomes an icon
- **Used by:** OMS: every page

#### StoreHeader

Logo, category links, search, account and cart.

- **Where:** `apps/storefront/src/components/layout`. Add
- **Props:** `categories`, `cartCount`, `user?`
- **Variants:** Full; checkout (logo and help only)
- **States:** Default, scrolled, menu open
- **Responsive:** Phone: menu, logo and cart; links move into a drawer
- **Used by:** storefront: 10 pages

#### StoreFooter

Shop details, hours, contact and policies.

- **Where:** `apps/storefront/src/components/layout`. Add
- **Props:** `store`, `links`
- **Variants:** One
- **States:** Default
- **Responsive:** Groups fold on phones
- **Used by:** storefront: 7 pages

#### AccountNav

Move between account pages.

- **Where:** `apps/storefront/src/components/layout`. Add
- **Props:** `current`
- **Variants:** Side list; tabs
- **States:** Current
- **Responsive:** Phone: sideways tabs; side list on desktop
- **Used by:** storefront: 4 pages

## How pieces combine

```mermaid
flowchart TD
  Page["Order details page (fetches)"] --> PH[PageHeader]
  Page --> Items[OrderItemCard]
  Page --> Price[PriceSummary]
  Page --> Hist[Timeline]
  PH --> Badge[StatusBadge]
  Items --> Custom[CustomizationSummary]
  Items --> PD[PriceDisplay]
  Price --> PD
```

### One question, four displays

| Question | `display` | `multiple` | Required |
|---|---|---|---|
| Size | `card` | No | Yes |
| Flavor | `image` | No | Yes |
| Filling | `card` | No | No |
| Cream | `card` | No | Yes |
| Color | `swatch` | No | Yes |
| Decoration | `image` | Yes, up to a limit | No |

A swatch always shows the color's name, because color alone isn't enough to choose by.
