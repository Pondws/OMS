# Responsive guidelines

**Status:** proposed, Stage 6.

| Range | Width | Mainly used for |
|---|---|---|
| Phone | 320 to 767px | Most shoppers; drivers; a quick staff check |
| Tablet | 768 to 1023px | The kitchen |
| Desktop | 1024px and up | The office; shoppers comparing |

Design the phone layout first, then tablet and desktop. From 1280px a page may gain one more column. Everything must work at 320px, and at 200% zoom on desktop, with no sideways page scroll.

## Change the pattern, not just the size

| Pattern | Phone | Tablet | Desktop |
|---|---|---|---|
| OMS sidebar | Drawer | Icons, 48px | Open, 256px |
| Store navigation | Drawer | Links in the header | Links in the header |
| Data table | Cards through `renderCard` | Table, less important columns hidden | Full table |
| Table without cards | Scrolls sideways, first column stays | Same | Full table |
| Filters | Button and bottom sheet | Row, wraps | OMS: row. Store: side column |
| Form | 1 column | 2 columns | 2 columns and a side summary |
| Dialog | Bottom sheet | Centered | Centered |
| Side sheet | Full height, modal | 448px at the side | 448px, table stays usable |
| Tabs | Scroll sideways | Full row | Full row |
| Main action | `StickyActionBar` | `StickyActionBar` in the store | In the page |
| Page actions | One button and a menu | Buttons | Buttons |

## OMS

- **Dashboard:** "needs attention" and today's deliveries come before charts on phones. Key figures go 2, 2, then 4 across.
- **Tables:** every list with a status column must provide `renderCard`. Today the inventory table hides stock and status off screen at 390px.
- **Cards that replace rows** show four things at most: name, status, one number, one date. The whole card opens the record.
- **Production board:** one stage at a time on phones, with tabs and a stage menu. On tablets, columns are at least 260px wide and scroll.
- **Height:** the table fills the space left under the header and scrolls inside it, so paging always stays in view. On phones the whole page scrolls instead.

## Storefront

- **Product grid:** 1 column below 360px, then 2, 3 and 4.
- **Product page:** photos swipe; price and add button stay at the bottom. The bar hides while the keyboard is open.
- **Builder:** one question per screen, small preview on top, price and next at the bottom.
- **Checkout:** one column with the summary folded at the top. On desktop, the summary stays at the side.
- **Inputs:** 16px text, and `inputMode` set for phone, number and postcode.

## Sticky parts

Allow at most two on a phone: the header and one bottom bar.

| Part | Phone | Tablet | Desktop |
|---|---|---|---|
| OMS top bar | Stays | Stays | Stays |
| Storefront header | Hides going down, returns going up | Stays | Stays |
| `StickyActionBar` | Stays | Stays in the storefront | Not used |
| Table head | Not used (cards) | Stays in the table | Stays in the table |
| Order summary | Folded at the top | Folded at the top | Stays at the side |

- Leave 16px between a focused item and any sticky part.
- Bottom bars add the phone's safe area under their own padding.
- Full height screens fit the visible area, so browser bars never cover the button.

## Touch and mouse

- Size follows the pointer, not the width. Touch screens get 44px controls, so a kitchen tablet has large buttons at any width.
- Nothing appears only on hover.
- Every drag has a button or menu that does the same.

## Images

- Set the aspect ratio so nothing jumps: products 1:1, hero 4:5 on phones and 21:9 on desktop.
- Request a photo about as wide as it is shown: half the screen on phones, a third on tablets, a quarter on desktop.
- Load only the first visible image early.

## Check at these widths

320, 390, 768, 1024, 1280 and 1600px, in Thai, with the longest real product name, an empty list, and a 12 item order.

## Page by page

Each page entry in [04-oms-ui-specification.md](./04-oms-ui-specification.md) and [05-ecommerce-ui-specification.md](./05-ecommerce-ui-specification.md) has its own responsive line and names a wireframe drawn for all three sizes.
