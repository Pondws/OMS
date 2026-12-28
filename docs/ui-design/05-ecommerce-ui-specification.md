# E-commerce interface specification

**Status:** proposed, Stage 5. Screens are not implemented.

The storefront is for people buying a cake for a date. Three answers must always be easy to find: what it looks like, what it costs, and when it can be ready.

## Shell

```text
Desktop, header 72px
┌────────────────────────────────────────────────────────────────────────────────┐
│ Logo  Cakes  Design a cake  Gift sets  Bakery   [Search.....]  Account  Cart 2 │
├────────────────────────────────────────────────────────────────────────────────┤
│ Content, 32px gutter, at most 1280px wide                                      │
├───────────────────┬───────────────────┬───────────────────┬────────────────────┤
│ Hours             │ Contact, LINE     │ Delivery area     │ Policies           │
└───────────────────┴───────────────────┴───────────────────┴────────────────────┘
```

```text
Tablet, header 64px                                Phone, header 64px
┌──────────────────────────────────────────────┐   ┌─────────────────────────────┐
│ [menu]  Logo     [search] [account] [cart 2] │   │ [menu] Logo  [search][cart] │
├──────────────────────────────────────────────┤   ├─────────────────────────────┤
│ Content, 24px gutter                         │   │ Content, 16px gutter        │
├──────────────────────────────────────────────┤   ├─────────────────────────────┤
│ Footer, 2 columns                            │   │ Hours              [v]      │
└──────────────────────────────────────────────┘   │ Contact            [v]      │
                                                   └─────────────────────────────┘
```

- The header stays in view. On phones it hides when scrolling down and returns when scrolling up.
- Checkout uses a shorter header with the logo and a help link, so nothing pulls people away.
- The footer holds hours, address, phone, LINE, delivery area and policies.

## Navigation

| Link | Goes to | Pastel |
|---|---|---|
| เค้ก | `/products?category=fixed` | Pink |
| ออกแบบเค้ก | `/custom-cake` | Yellow |
| เซ็ตของขวัญ | `/products?category=set` | Peach |
| เบเกอรี | `/products?category=bakery` | Sage |

Occasions such as birthdays, thank-yous and office parties are filters, not menu items. They can change with the season without touching the menu.

## Wireframes

For desktop (1280px), tablet (768px) and phone (390px). Each page entry names the one it follows.

How to read them: `[ ]` is a button or field, `( )` is a chip or choice, `[#]` is a category swatch, `[p]` a photo, `[t]` a thumbnail, `v` marks the selected answer or a finished step.

### Wireframe: Home

```text
Desktop
┌────────────────────────────────────────┬───────────────────────────────────────┐
│ PINK FIELD                             │ Cake photo, 480px tall                │
│ Headline, 48/64                        │                                       │
│ One line of text                       │                                       │
│ [ Choose a cake ]  Design your own     │                                       │
├───────────────────┬───────────────────┬┴──────────────────┬────────────────────┤
│ Cakes             │ Custom            │ Sets              │ Bakery             │
│ pink              │ yellow            │ peach             │ sage               │
├───────────────────┴───────────────────┴───────────────────┴────────────────────┤
│ (Birthday) (Thank you) (Office) (Gift) (Any day)                               │
├────────────────────────────────────────────────────────────────────────────────┤
│ Best sellers                                                           See all │
├───────────────────┬───────────────────┬───────────────────┬────────────────────┤
│ card              │ card              │ card              │ card               │
├───────────────────┴───────────────────┴───────────────────┴────────────────────┤
│ YELLOW FIELD  Design your cake in 6 steps                            [ Start ] │
├───────────────────────────────────────┬────────────────────────────────────────┤
│ Promotion                             │ Featured                               │
└───────────────────────────────────────┴────────────────────────────────────────┘
```

```text
Tablet                                             Phone
┌───────────────────────┬──────────────────────┐   ┌────────────────────────────┐
│ Headline, button      │ Photo                │   │ Photo, 4:5                 │
├───────────────────────┼──────────────────────┤   ├────────────────────────────┤
│ Cakes                 │ Custom               │   │ Headline, 36/50            │
├───────────────────────┼──────────────────────┤   │ [ Choose a cake ]          │
│ Sets                  │ Bakery               │   ├─────────────┬──────────────┤
├───────────────────────┴──────────────────────┤   │ Cakes       │ Custom       │
│ Occasion chips                               │   ├─────────────┼──────────────┤
├───────────────┬───────────────┬──────────────┤   │ Sets        │ Bakery       │
│ card          │ card          │ card         │   ├─────────────┴──────────────┤
├───────────────┴───────────────┴──────────────┤   │ (Birthday) (Thanks) >      │
│ Design your cake  [ Start ]                  │   ├─────────────┬──────────────┤
├──────────────────────────────────────────────┤   │ card        │ card   >     │
│ Promotion, featured                          │   ├─────────────┴──────────────┤
└──────────────────────────────────────────────┘   │ Design your cake           │
                                                   │ [ Start ]                  │
                                                   └────────────────────────────┘
```

### Wireframe: Product listing

```text
Desktop, 3 cards beside the filters
┌────────────────────────────────────────────────────────────────────────────────┐
│ Cakes   24 results                                           [Sort: Popular v] │
│ (Birthday x) (Under 1,000 x)  Clear all                                        │
├──────────────────────┬──────────────────┬──────────────────┬───────────────────┤
│ Filters, 240px       │ [photo 1:1]      │ card             │ card              │
│ Category             │ Name             │                  │                   │
│ Occasion             │ Price            │                  │                   │
│ Price                │ Ready 21 Dec     │                  │                   │
│ Date needed          │                  │                  │                   │
├──────────────────────┼──────────────────┼──────────────────┼───────────────────┤
│                      │ card             │ card             │ card              │
├──────────────────────┴──────────────────┴──────────────────┴───────────────────┤
│ [ Load more ]   Showing 12 of 24                                               │
└────────────────────────────────────────────────────────────────────────────────┘
```

```text
Tablet
┌──────────────────────────────────────────────┐
│ Cakes, 24                  [Filter 2] [Sort] │
├───────────────┬───────────────┬──────────────┤
│ card          │ card          │ card         │
├───────────────┼───────────────┼──────────────┤
│ card          │ card          │ card         │
├───────────────┴───────────────┴──────────────┤
│ [ Load more ]                                │
└──────────────────────────────────────────────┘

Phone
┌────────────────────────────┐
│ Cakes, 24 results          │
├─────────────┬──────────────┤
│ [Filter 2]  │ [Sort]       │
├─────────────┼──────────────┤
│ [photo]     │ [photo]      │
│ Name        │ Name         │
│ Price       │ Price        │
│ From 21 Dec │ From 21 Dec  │
├─────────────┴──────────────┤
│ [ Load more ]              │
└────────────────────────────┘

Phone, filter sheet
┌────────────────────────────┐
│ Filter                 [x] │
├────────────────────────────┤
│ Category                   │
│ [ ] Cakes  [x] Custom      │
├────────────────────────────┤
│ Price                      │
│ [min] - [max]              │
├────────────────────────────┤
│ Date needed                │
├────────────────────────────┤
│ [Clear]  [Show 24]         │
└────────────────────────────┘
```

### Wireframe: Product detail

```text
Desktop, 7 and 5 columns
┌──────┬────────────────────────────────┬────────────────────────────────────────┐
│ [t]  │ Photo 1:1                      │ [#] Fixed cake                         │
│      │                                │ Name, 30/42                            │
│      │ Click for full screen          │ Price       Ready from 21 Dec          │
│      │                                │                                        │
│      │                                │ Size (required)                        │
│      │                                │ [ 1 lb ]  [ 2 lb  +350  v ]            │
│      │ Sticky while the               │ Message (optional)  0/25               │
│      │ choices scroll                 │ Add-ons    Candles [- 0 +]             │
│      │                                │                                        │
│      │                                │ [- 1 +]  [ Add to cart ]               │
├──────┴────────────────────────────────┴────────────────────────────────────────┤
│ Details, allergens, storage                                                    │
├────────────────────────────────────────────────────────────────────────────────┤
│ Related products, 4 cards                                                      │
└────────────────────────────────────────────────────────────────────────────────┘
```

```text
Tablet                                             Phone
┌───────────────────────┬──────────────────────┐   ┌────────────────────────────┐
│ Photo                 │ Name, price          │   │ Photo, swipe         1 / 5 │
│                       │ Size                 │   ├────────────────────────────┤
│                       │ Message              │   │ [#] Fixed cake             │
│                       │ Add-ons              │   │ Name                       │
├───────────────────────┴──────────────────────┤   │ Price                      │
│ Details, allergens                           │   │ Ready from 21 Dec          │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ Related, 3 cards                             │   │ Size (required)            │
├──────────────────────────────────────────────┤   │ [1 lb]                     │
│ Total 1,040                  [ Add to cart ] │   │ [2 lb  +350  v]            │
└──────────────────────────────────────────────┘   ├────────────────────────────┤
                                                   │ Message (optional)         │
                                                   ├────────────────────────────┤
                                                   │ Add-ons                    │
                                                   ├────────────────────────────┤
                                                   │ Details            [v]     │
                                                   ├────────────────────────────┤
                                                   │ 1,040  [Add to cart]       │
                                                   └────────────────────────────┘
```

### Wireframe: Custom cake builder

```text
Desktop, 3, 6 and 3 columns
┌────────────────────────────────────────────────────────────────────────────────┐
│ Design your cake                                          Saved on this device │
├──────────────────┬────────────────────────────────────┬────────────────────────┤
│ v Size           │ Step 2 of 6: Flavor                │ Cake drawing           │
│ * Flavor         │ Pick one (required)                │                        │
│ o Cream, color   │ [img v] [img] [img]                │ 2 lb, chocolate        │
│ o Decoration     │                                    │ -----------            │
│ o Message        │ Filling (optional)                 │ Total 1,290            │
│ o Review         │ [card] [card]                      │ Ready 24 Dec           │
│                  │                                    │                        │
│                  │ [Back]                      [Next] │                        │
└──────────────────┴────────────────────────────────────┴────────────────────────┘
```

```text
Tablet
┌──────────────────────────────────────────────┐
│ Step 2 of 6  Flavor  [===---]                │
├────────────────────────────┬─────────────────┤
│ [img v] [img]              │ Drawing         │
│ [img]   [img]              │ Choices         │
│                            │                 │
│ Filling (optional)         │                 │
├────────────────────────────┴─────────────────┤
│ 1,290                          [Back] [Next] │
└──────────────────────────────────────────────┘

Phone
┌────────────────────────────┐
│ < Step 2 of 6  [===---]    │
├────────────────────────────┤
│ [drawing]      See summary │
├────────────────────────────┤
│ Flavor (required)          │
├─────────────┬──────────────┤
│ [img v]     │ [img]        │
├─────────────┼──────────────┤
│ [img]       │ [img]        │
├─────────────┴──────────────┤
│ Filling (optional)         │
├────────────────────────────┤
│ 1,290             [ Next ] │
└────────────────────────────┘

Phone, review
┌────────────────────────────┐
│ < Step 6 of 6  Review      │
├────────────────────────────┤
│ Size    2 lb          Edit │
│ Flavor  Choco         Edit │
│ Cream   Fresh         Edit │
│ Message ...           Edit │
├────────────────────────────┤
│ Price lines                │
│ Total                1,290 │
├────────────────────────────┤
│ Ready from 24 Dec          │
├────────────────────────────┤
│ [ Add to cart ]            │
└────────────────────────────┘
```

### Wireframe: Set detail

```text
Desktop
┌──────────────────────────────────┬─────────────────────────────────────────────┐
│ Photos 1:1                       │ [#] Gift set   Name                         │
│                                  │ Price    Save 150                           │
│ [t] [t] [t]                      │ 4 items inside:                             │
│                                  │ [p] Cake 1 lb     Customize  >              │
│                                  │ [p] Cookies x12   Swap       >              │
│                                  │ [p] Tea           Included                  │
│                                  │ Add-ons                                     │
│                                  │ [ Add to cart ]  1 item to finish           │
├──────────────────────────────────┴─────────────────────────────────────────────┤
│ Details, allergens                                                             │
└────────────────────────────────────────────────────────────────────────────────┘
```

```text
Tablet
┌──────────────────────┬───────────────────────┐
│ Photos               │ Name, price           │
├──────────────────────┴───────────────────────┤
│ Item rows, full width                        │
├──────────────────────────────────────────────┤
│ Total                        [ Add to cart ] │
└──────────────────────────────────────────────┘

Phone
┌────────────────────────────┐
│ Photos, swipe              │
├────────────────────────────┤
│ Name                       │
│ Price, saving              │
├────────────────────────────┤
│ [p] Cake       Customize > │
├────────────────────────────┤
│ [p] Cookies         Swap > │
├────────────────────────────┤
│ [p] Tea           Included │
├────────────────────────────┤
│ Total              [ Add ] │
└────────────────────────────┘

Phone, swap sheet
┌────────────────────────────┐
│ Swap cookies           [x] │
├────────────────────────────┤
│ (v) Butter cookies         │
│     Included               │
│ ( ) Almond cookies         │
│     +40                    │
│ ( ) Brownie                │
│     Sold out 21 Dec        │
├────────────────────────────┤
│ [ Use this ]               │
└────────────────────────────┘
```

### Wireframe: Cart

```text
Desktop
┌────────────────────────────────────────────────────────────────────────────────┐
│ Cart (2)                                                                       │
├──────────────────────────────────────────────────┬─────────────────────────────┤
│ [photo] Custom cake                        1,290 │ Subtotal      1,470         │
│         2 lb, chocolate, pink...                 │ Delivery   at checkout      │
│         [Edit] [Remove]  [- 1 +]                 │ Total         1,470         │
│                                                  │ Ready from 24 Dec           │
│ [photo] Cookies                              180 │ [ Checkout ]                │
└──────────────────────────────────────────────────┴─────────────────────────────┘
```

```text
Tablet                                             Phone
┌──────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Items, full width                            │   │ Cart (2)                   │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ Total, date                     [ Checkout ] │   │ [p] Custom cake            │
└──────────────────────────────────────────────┘   │     2 lb, chocolate...     │
                                                   │     [- 1 +]          1,290 │
                                                   │     Edit   Remove          │
                                                   ├────────────────────────────┤
                                                   │ Ready from 24 Dec, set by  │
                                                   │ Custom cake                │
                                                   ├────────────────────────────┤
                                                   │ 1,470         [ Checkout ] │
                                                   └────────────────────────────┘
```

### Wireframe: Checkout

```text
Desktop, summary stays in view
┌────────────────────────────────────────────────────────────────────────────────┐
│ Logo                                                                      Help │
├──────────────────────────────────────────────────┬─────────────────────────────┤
│ 1 Contact        Name, phone                Edit │ Order summary               │
│ 2 Method         [Delivery v] [Pickup]           │ [p] Custom cake  1,290      │
│ 3 Address        fields                          │ [p] Cookies        180      │
│ 4 Date and time  [calendar] [slots]              │ Delivery            60      │
│ 5 Payment        (v) PromptPay                   │ Total            1,530      │
│                  ( ) Card                        │                             │
│                  ( ) Transfer, slip              │ [ Pay 1,530 ]               │
└──────────────────────────────────────────────────┴─────────────────────────────┘
```

```text
Tablet                                             Phone
┌──────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Summary, folded                    1,530 [v] │   │ Logo                  Help │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ 1 Contact: name | phone                      │   │ Summary          1,530 [v] │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ 2 Method                                     │   │ 1 Contact          Edit    │
├─────────────────────────┬────────────────────┤   ├────────────────────────────┤
│ 4 Calendar              │ Slots              │   │ 2 [Delivery] [Pickup]      │
├─────────────────────────┴────────────────────┤   ├────────────────────────────┤
│ 5 Payment                                    │   │ 3 Address                  │
├──────────────────────────────────────────────┤   ├────────────────────────────┤
│ [ Pay 1,530 ]                                │   │ 4 Calendar                 │
└──────────────────────────────────────────────┘   │ [10-11] [11-12]            │
                                                   │ [13-14] full               │
                                                   ├────────────────────────────┤
                                                   │ 5 Payment                  │
                                                   ├────────────────────────────┤
                                                   │ [ Pay 1,530 ]              │
                                                   └────────────────────────────┘
```

### Wireframe: Order confirmation and tracking

```text
Desktop and tablet, 720px column                       Phone
┌──────────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Order #1042 received                             │   │ #1042 [Waiting]            │
│ [Waiting for payment]                            │   ├────────────────────────────┤
├──────────────────────────────────────────────────┤   │ QR, full width             │
│ PromptPay QR, 240px                              │   │ 1,530, 14:32 left          │
│ 1,530, 14:32 left                                │   │ [Save QR] [Upload slip]    │
│ [Upload slip]                                    │   ├────────────────────────────┤
├──────────────────────────────────────────────────┤   │ Timeline                   │
│ What happens next: timeline                      │   ├────────────────────────────┤
├──────────────────────────────────────────────────┤   │ Items              [v]     │
│ Items, date, place                               │   └────────────────────────────┘
└──────────────────────────────────────────────────┘
```

### Wireframe: Account

```text
Desktop, 3 and 9 columns                                            Phone and tablet, tabs on top
┌──────────────────┬────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Profile          │ Orders   [Active] [Past]                   │   │ [Profile] [Orders *] >     │
│ Orders *         │                                            │   ├────────────────────────────┤
│ Addresses        │ #1042  20 Dec  [In production]  1,530      │   │ #1042              [badge] │
│ Sign out         │ [p][p]  2 items              [Order again] │   │ 20 Dec, 2 items            │
└──────────────────┴────────────────────────────────────────────┘   │ 1,530                      │
                                                                    │ [Order again]              │
                                                                    └────────────────────────────┘
```

### Wireframe: Sign in and register

```text
Desktop and tablet, 440px column                 Phone
┌────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Logo                                       │   │ Logo                       │
├────────────────────────────────────────────┤   ├────────────────────────────┤
│ [Sign in *] [Register]                     │   │ [Sign in *] [Register]     │
│ Email or phone                             │   │ Email or phone             │
│ Password            [show]                 │   │ Password        [show]     │
│ Forgot password?                           │   │ [ Sign in ]                │
│ [ Sign in ]                                │   │ Continue as guest          │
│                                            │   └────────────────────────────┘
│ Continue as guest  (from checkout only)    │
└────────────────────────────────────────────┘
```

## Product configuration

### Builder steps

| Step | Asks | Component | Required |
|---|---|---|---|
| 1 ขนาด | Size, with servings | `ProductOptionGroup` card | Yes |
| 2 รสชาติ | Flavor, then filling | `ProductOptionGroup` image, then card | Flavor yes, filling no |
| 3 ครีมและสี | Cream, then color | `ProductOptionGroup` card, then swatch | Yes |
| 4 ตกแต่ง | Decorations, reference photos | `ProductOptionGroup` image, `ImageUpload` | No |
| 5 ข้อความ | Words on the cake | `CakeMessageInput` | No |
| 6 ตรวจสอบ | Everything, the price and earliest date | `CustomizationSummary`, `PriceSummary` | – |

Related questions share a step. Ten screens would feel endless; one long page would hide the price and progress.

### What the interface must always show

| Need | How |
|---|---|
| Required | "(ต้องเลือก)" beside the question |
| Optional | "(ไม่บังคับ)", and the next button is never blocked |
| Selected | Edge, tint and check mark, and the answer repeated in the summary |
| Added price | "+฿350" on the answer. "รวมในราคาแล้ว" when free. Never blank |
| Running total | Always in view, announced politely when it changes |
| Error | Beside the question, with focus moved to it. The next button stays active so people can find out what is missing |
| Progress | `Stepper` with finished steps marked and clickable |
| Not available | Disabled with a reason, such as "หมดสำหรับวันที่เลือก" |

### Rules

- Changing an earlier answer keeps later ones. If one no longer fits, name it and ask again.
- Reference photos are guidance. Text beside the upload says the cake will be similar, not identical.
- Assumption: the builder's price is final and the last button is "เพิ่มลงตะกร้า". If the shop has to confirm first, only step 6 and the order statuses change. See D-13.

## Dates

1. Product cards and pages show the earliest date, such as "รับได้ 21 ธ.ค.".
2. The cart shows one earliest date for everything and names the item that sets it.
3. Checkout offers only real dates and slots. Full and closed days stay visible with a reason.

## Checkout flow

```mermaid
flowchart LR
  Cart --> Contact[Contact] --> Method{Delivery or pickup}
  Method -->|Delivery| Address --> Slot[Date and time]
  Method -->|Pickup| Slot
  Slot --> Pay[Payment method] --> Done[Confirmation]
  Pay -->|Failed| Pay
```

| Payment choice | What the person sees |
|---|---|
| PromptPay QR | QR code, exact amount and time left on the confirmation page |
| Card | The payment provider's own fields |
| Bank transfer with slip | Account details, amount, and slip upload |

Choices are radio cards. Only the selected one shows its details.

## Pages

### Shop

#### Home

`/` · New

- **Purpose:** Help people start from an occasion, a category or a favorite.
- **Layout:** Full width bands
- **Wireframe:** [Home](#wireframe-home)
- **Order of information:** 1 Offer and main button. 2 Categories. 3 Occasions. 4 Best sellers. 5 Custom cake invitation. 6 Promotions and featured
- **Components:** `StoreHeader`, `SectionHeader`, `CategoryLabel`, `ProductGrid`, `ProductCard`, `FilterChip`, `StoreFooter`
- **Interactions:** Category tiles and occasion chips open the listing already filtered. One hero, not a carousel
- **Empty:** A band with no content is left out
- **Loading:** Product rows show skeletons; the hero never shifts
- **Error:** A failed row is left out; the page still works
- **Responsive:** Phone: categories 2 by 2, product rows swipe sideways with the next card showing

#### Product listing

`/products, /search` · New

- **Purpose:** Narrow down to a cake that fits the need and the date.
- **Layout:** Filters at the side, grid beside
- **Wireframe:** [Product listing](#wireframe-product-listing)
- **Order of information:** 1 Result count and active filters. 2 Products with price and earliest date. 3 Sorting
- **Components:** `StoreHeader`, `SearchInput`, `FilterBar`, `FilterChip`, `ProductGrid`, `ProductCard`, `EmptyState`, `StoreFooter`, `ErrorState`
- **Interactions:** Filter by category, occasion, price and date needed. Sort by popular, new, price. "ดูเพิ่มเติม" loads more and keeps the place when coming back. Filters live in the URL
- **Empty:** No match: show which filter to remove, and offer a custom cake
- **Loading:** Skeleton grid
- **Error:** `ErrorState` in the grid; filters are kept
- **Responsive:** Phone: 2 columns; filter and sort buttons stay under the header; filters open as a sheet with a live count

#### Product detail

`/products/[slug]` · New

- **Purpose:** Answer every question and add to cart.
- **Layout:** Gallery left, choices right
- **Wireframe:** [Product detail](#wireframe-product-detail)
- **Order of information:** 1 Photos. 2 Name, price, earliest date. 3 Required options. 4 Message and add-ons. 5 Quantity and add. 6 Details, allergens, related
- **Components:** `StoreHeader`, `ImageGallery`, `PriceDisplay`, `CategoryLabel`, `ProductOptionGroup`, `ProductOptionItem`, `ProductAddonSelector`, `CakeMessageInput`, `QuantityStepper`, `StickyActionBar`, `ProductGrid`, `StoreFooter`
- **Interactions:** The price follows the choices. Combinations that don't exist are disabled with a reason. Adding opens a small confirmation with "ดูตะกร้า"
- **Empty:** Sold out: show the next date and similar cakes
- **Loading:** Photo and text skeletons
- **Error:** Not found: search and best sellers
- **Responsive:** Phone: swipe gallery; price and add button in `StickyActionBar`. Pressing it early scrolls to the first unanswered option

#### Custom cake builder

`/custom-cake` · New

- **Purpose:** Design a cake without baking knowledge, and always know the price.
- **Layout:** Steps left, preview and price right
- **Wireframe:** [Custom cake builder](#wireframe-custom-cake-builder)
- **Order of information:** 1 Current question. 2 Progress. 3 Running price. 4 Choices so far
- **Components:** `StoreHeader`, `Stepper`, `ProductOptionGroup`, `ProductOptionItem`, `CakeMessageInput`, `ImageUpload`, `CakePreview`, `CustomizationSummary`, `PriceSummary`, `StickyActionBar`, `ConfirmDialog`
- **Interactions:** Six steps, described below. Go back to any finished step without losing choices. The draft is kept on this device
- **Empty:** A default cake is drawn from the start
- **Loading:** Options skeleton; the preview keeps its size
- **Error:** A missing answer is marked in place and focused. An option that sold out meanwhile is named, with alternatives
- **Responsive:** Phone: one question per screen, small preview on top, price and "ถัดไป" at the bottom

#### Set detail

`/sets/[slug]` · New

- **Purpose:** Understand a set quickly and personalize parts of it.
- **Layout:** Gallery left, items right
- **Wireframe:** [Set detail](#wireframe-set-detail)
- **Order of information:** 1 What is inside. 2 Price and saving. 3 Items to swap or customize. 4 Add-ons
- **Components:** `StoreHeader`, `ImageGallery`, `PriceDisplay`, `ProductImage`, `ProductOptionGroup`, `CakeMessageInput`, `ProductAddonSelector`, `PriceSummary`, `SideSheet`, `StickyActionBar`, `StoreFooter`
- **Interactions:** Each item says "รวมในเซ็ต", "เปลี่ยนได้" or "ปรับแต่งได้". Changing opens a sheet for that item only. Items that need an answer are counted
- **Empty:** An item sold out: its swap choices open first
- **Loading:** Skeleton
- **Error:** Not found: link to other sets
- **Responsive:** Phone: items as rows; sheet is full height; sticky total

### Buy

#### Cart

`/cart` · New

- **Purpose:** Check choices before paying.
- **Layout:** Items left, total right
- **Wireframe:** [Cart](#wireframe-cart)
- **Order of information:** 1 Items with choices. 2 Earliest date for the whole cart. 3 Total
- **Components:** `StoreHeader`, `OrderItemCard`, `CustomizationSummary`, `QuantityStepper`, `PriceSummary`, `EmptyState`, `ConfirmDialog`, `StickyActionBar`, `StoreFooter`
- **Interactions:** Edit opens the item with its choices filled in. Remove has undo. A note explains which item sets the earliest date. A discount code can be entered under the total
- **Empty:** "ยังไม่มีสินค้าในตะกร้า" with best sellers
- **Loading:** Skeleton rows
- **Error:** Price or stock changed: marked on the item, and checkout waits until accepted
- **Responsive:** Phone: total and checkout in `StickyActionBar`

#### Checkout

`/checkout` · New

- **Purpose:** Finish an order with the least typing.
- **Layout:** Form left, summary right
- **Wireframe:** [Checkout](#wireframe-checkout)
- **Order of information:** 1 Contact. 2 Delivery or pickup. 3 Address. 4 Date and time. 5 Payment. 6 Place order
- **Components:** `StoreHeader`, `FormField`, `FulfillmentPicker`, `OrderSummary`, `PriceSummary`, `StickyActionBar`, `ErrorState`
- **Interactions:** One page with numbered sections; a finished section folds to one line with "แก้ไข". Pickup hides the address. Guests can order. The button names the amount: "ชำระ ฿1,290". A discount code can be entered in the summary
- **Empty:** Empty cart: back to the cart page
- **Loading:** Date slots load on their own; the button locks while sending
- **Error:** Errors are listed at the top and linked. Slot taken: keep everything and ask only for a new time. Payment failed: the order is kept and can be retried
- **Responsive:** Phone: summary folds at the top, one column, correct keyboard per field

#### Order confirmation

`/order/[number]/thanks` · New (gap in the brief)

- **Purpose:** Confirm the order and say what happens next.
- **Layout:** Single column
- **Wireframe:** [Order confirmation and tracking](#wireframe-order-confirmation-and-tracking)
- **Order of information:** 1 Order number. 2 Date and method. 3 How to pay, if still due. 4 Items
- **Components:** `StoreHeader`, `StatusBadge`, `Timeline`, `OrderSummary`, `StoreFooter`
- **Interactions:** PromptPay: QR code with amount and time left, plus slip upload. Offer an account to guests
- **Empty:** Not used
- **Loading:** Waiting for payment updates by itself
- **Error:** Payment not confirmed yet: say so, and that the order is safe
- **Responsive:** Phone: QR can be saved as an image

### Account

#### Track an order

`/track` · New

- **Purpose:** Check an order without signing in.
- **Layout:** Single column
- **Wireframe:** [Order confirmation and tracking](#wireframe-order-confirmation-and-tracking)
- **Order of information:** 1 Where it is now. 2 Expected time. 3 Contact the shop
- **Components:** `StoreHeader`, `FormField`, `Timeline`, `StatusBadge`, `OrderItemCard`, `StoreFooter`
- **Interactions:** Enter order number and phone number. A link from a message opens it directly
- **Empty:** Form only
- **Loading:** Skeleton timeline
- **Error:** No match: one message for both fields, with the shop contact
- **Responsive:** Phone: same order, one column

#### Sign in and register

`/login, /register` · New (gap in the brief)

- **Purpose:** Get into an account, or carry on as a guest.
- **Layout:** Single column
- **Wireframe:** [Sign in and register](#wireframe-sign-in-and-register)
- **Order of information:** 1 Sign in. 2 Register. 3 Continue as guest, from checkout
- **Components:** `StoreHeader`, `FormField`, `ErrorState`
- **Interactions:** Paste and password managers work. Returns to the page the person came from
- **Empty:** Not used
- **Loading:** Button shows progress
- **Error:** Shown above the form and linked to the field
- **Responsive:** Phone: one column, 16px inputs

#### Profile

`/account` · New

- **Purpose:** Keep contact details right.
- **Layout:** Account
- **Wireframe:** [Account](#wireframe-account)
- **Order of information:** 1 Name and phone. 2 Email. 3 Password
- **Components:** `AccountNav`, `CardBody`, `FormField`
- **Interactions:** Edit in place and save per section
- **Empty:** Missing phone: ask for it, with the reason
- **Loading:** Skeleton
- **Error:** Server errors show at the top of the form and beside the field; typed data is never lost
- **Responsive:** Phone: tabs on top

#### Order history

`/account/orders` · New

- **Purpose:** Find a past order and order it again.
- **Layout:** Account
- **Wireframe:** [Account](#wireframe-account)
- **Order of information:** 1 Active orders. 2 Past orders
- **Components:** `AccountNav`, `OrderCard`, `StatusBadge`, `FilterChip`, `EmptyState`, `ErrorState`
- **Interactions:** "สั่งอีกครั้ง" puts items in the cart and lists anything no longer sold
- **Empty:** "ยังไม่มีออเดอร์" with a link to the shop
- **Loading:** Skeleton cards
- **Error:** The page shell stays; `ErrorState` with retry
- **Responsive:** Phone: full width cards

#### Order details

`/account/orders/[number]` · New

- **Purpose:** See one order, its progress and its receipt.
- **Layout:** Account
- **Wireframe:** [Account](#wireframe-account)
- **Order of information:** 1 Status and progress. 2 Date and place. 3 Items. 4 Payment
- **Components:** `AccountNav`, `Timeline`, `StatusBadge`, `OrderItemCard`, `CustomizationSummary`, `PriceSummary`, `ConfirmDialog`
- **Interactions:** Pay, upload a slip, cancel while allowed, order again, contact the shop
- **Empty:** Not used
- **Loading:** Skeleton
- **Error:** Not found: link back to orders
- **Responsive:** Phone: one column, next action at the bottom

#### Saved addresses

`/account/addresses` · New

- **Purpose:** Reuse addresses at checkout.
- **Layout:** Account
- **Wireframe:** [Account](#wireframe-account)
- **Order of information:** 1 Default address. 2 Others
- **Components:** `AccountNav`, `CardBody`, `FormField`, `SideSheet`, `ConfirmDialog`, `EmptyState`, `ErrorState`
- **Interactions:** Add or edit in a sheet. Set a default. Warn when outside the delivery area
- **Empty:** "ยังไม่มีที่อยู่" with "เพิ่มที่อยู่"
- **Loading:** Skeleton cards
- **Error:** The page shell stays; `ErrorState` with retry
- **Responsive:** Phone: full height sheet
