# Product master data: overview

The lists that products are built from: categories, tags and variant attributes with their options, plus the configuration of custom cakes and add-ons. Set up once, reused by every product, changed rarely and carefully.

Design only. Screens are on the [OMS canvas](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#page-pmd); the product form and variant screens are on its products page.

## Information architecture

| Group | Menu item | Holds | Specification |
|---|---|---|---|
| Product management | สินค้า, เซ็ตสินค้า | Products and their own variants, product sets | [05-products](../05-products.md), [06-product-sets](../06-product-sets.md), [06](./06-product-variant-integration.md) |
| Product master data | หมวดหมู่, แท็ก, คุณลักษณะ | Categories, tags, variant attributes and options | [02](./02-category-management.md), [03](./03-tag-management.md), [04](./04-variant-attribute-management.md), [05](./05-variant-option-management.md) |
| Product configuration | เค้กสั่งทำ, ของเสริม | Custom cake option groups and templates; add-ons | [07-custom-cake-configuration](../07-custom-cake-configuration.md), [Add-ons](#add-ons) |

```mermaid
flowchart TD
  S[Sidebar] --> PM[สินค้า]
  S --> MD[ข้อมูลหลักสินค้า]
  S --> PC[การปรับแต่งสินค้า]
  PM --> P[สินค้า]
  PM --> SE[เซ็ตสินค้า]
  MD --> C[หมวดหมู่]
  MD --> T[แท็ก]
  MD --> A[คุณลักษณะ]
  A --> O[ตัวเลือก ภายในคุณลักษณะ]
  PC --> CC[เค้กสั่งทำ]
  PC --> AO[ของเสริม]
  P --> V[ตัวเลือกสินค้า ภายในแต่ละสินค้า]
  C -.-> P
  T -.-> P
  O -.-> V
  AO -.-> P
```

The three groups are three headings in the sidebar ([see the sidebar](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main)). Master data sits after daily work and before operations; it is reached directly, and also from the product form wherever a field uses it.

## Three levels, never mixed

| Level | What it is | Example | Where it lives | Has SKU and price |
|---|---|---|---|---|
| Variant attribute | A question shared by the shop | ขนาด, รสชาติ, สีครีม | Master data, [04](./04-variant-attribute-management.md) | No |
| Variant option | One answer to that question | 1 ปอนด์, 2 ปอนด์, วานิลลา | Inside its attribute, [05](./05-variant-option-management.md) | No |
| Product variant | One product’s combination of options | เค้กสตรอว์เบอร์รี 2 ปอนด์ วานิลลา | Inside the product, [06](./06-product-variant-integration.md) | Yes, its own |

There is no shop-wide list of product variants. A product picks attributes and the options it can make, then generates its own variants. Two products that both offer “2 ปอนด์ วานิลลา” have separate variants with separate SKUs, prices, images and availability.

The attribute list explains this in a strip of three boxes at the top ([Attributes](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes)), because the words are easy to confuse.

### Variant attributes and custom cake options

They look alike and are kept apart on purpose.

| | Variant attribute | Custom cake option group |
|---|---|---|
| Used by | Fixed cakes, bakery, sets | Custom cakes only |
| Price | Each variant has its own price | Each answer adds to the template’s start price |
| SKU | One per variant | One per template |
| Combinations | Generated in advance, can be excluded | Answered by the customer, limited by rules |
| Specified in | This folder | [07-custom-cake-configuration](../07-custom-cake-configuration.md) |

## Screens

| Screen | Address | Screens |
|---|---|---|
| Category list | /products/categories | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories-m) |
| Create or edit category | /products/categories/fruit-cakes | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm-m) |
| Tag list | /products/tags | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags-m) |
| Create or edit tag | Dialog | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs) |
| Variant attribute list | /products/attributes | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes-m) |
| Attribute detail and options | /products/attributes/size | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-m) |
| Option dialogs | Dialog | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs) |
| Delete and in-use dialogs | Dialog | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs) |
| Master data states | – | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterStates) |
| Add-ons | /products/add-ons | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AddOns) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AddOns-m) |
| Pickers in the product form | Popover | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers) |
| Product variants | /products/ck-str/variants | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-m) |
| Edit variant | /products/ck-str/variants/2c | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit-m) |
| Variant dialogs | Dialog | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs) |



## Shared rules

1. **Show the impact first.** Any change to an item that products use names how many products change, before saving.
2. **Never change products silently.** Deactivating stops new use; existing products and variants change only if the person chooses it in the dialog.
3. **History stays.** Orders store the names, prices, SKUs and categories they were placed with. No master data change rewrites them.
4. **Delete only what nothing uses.** Otherwise the dialog offers what is possible: move, remove from products, or deactivate.
5. **Codes freeze once used.** Slugs can change with a redirect. Attribute codes and option values lock, because SKUs contain them.
6. **One way to look up and pick.** The same table, form, picker and status badge in all master data, see [09](./09-master-data-components.md).

## Who can do what

| | Admin | Manager | Staff | Kitchen |
|---|---|---|---|---|
| View master data | Yes | Yes | Yes | Yes |
| Create, edit, reorder, activate | Yes | Yes | No | No |
| Delete | Yes | Yes | No | No |
| Create a tag or category from the product form | Yes | Yes | No | No |

Staff see the same pages with buttons disabled and the reason written beside them ([MasterStates](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterStates)). This follows “Products and sets” in [14-staff-permissions](../14-staff-permissions.md#starting-access-levels).

## States in every master data module

Drawn together on [MasterStates](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterStates); dialogs on [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs) and [VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs).

| State | What the person sees |
|---|---|
| Default | The list, sorted by display order or by use |
| Loading | Skeleton rows after 300 ms; search and filters already work |
| Empty | Why it matters and one button to create the first item |
| Search results | Matches highlighted. A matching child category shows its parent greyed above it |
| No search results | “ไม่พบ ‘มะพร้าว’” with clear search, and create an item with that name |
| Error | “โหลดหมวดหมู่ไม่สำเร็จ ข้อมูลของคุณไม่ได้หายไป” with ลองอีกครั้ง |
| Validation errors | Problems listed on top, each also under its field; focus moves to the first |
| Success | Toast that names the item, with ดูในหน้าร้าน or เลิกทำ |
| Disabled | Read-only for staff; inactive items greyed with ปิดใช้งาน |
| Delete confirmation | For unused items. Focus starts on the safe choice |
| In-use warning | Counts, the first products, what is possible, and what happens to orders |


## Important scenarios

| # | Scenario | What the design does | Screen |
|---|---|---|---|
| 1 | Category used by products | Edit form says how many; delete asks where to move products; deactivate names products left without an active category | [CategoryForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm), [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs) |
| 2 | Tag used by products | Delete lists products and offers ปิดใช้งานแทน; deactivating keeps it on products | [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs) |
| 3 | Attribute used by products | Code locked; can’t be deleted; deactivation asks whether existing variants stay on sale; display type change names the products | [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail), [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs) |
| 4 | Option used by variants | Value locked; deactivation offers the same choice; delete refused with the variants listed | [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs) |
| 5 | Deleting something in use | Never a plain error. The dialog explains and offers the next possible step | [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs) |
| 6 | Deactivating master data | Hidden from pickers; already assigned products keep it, marked inactive; nothing turns off unless chosen | [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs) |
| 7 | Editing an option already used | Warning with counts; the button names the products; SKU, price and orders don’t change | [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs) |

## Add-ons

Things sold with a product, such as candles, cards and gift boxes ([Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AddOns) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AddOns-m)). Each add-on holds its price, the highest number per item, which categories or products may offer it, and optionally the stock item it uses. The product form only chooses which add-ons to offer.

- **List:** name, price, highest number, applies to, stock item, status. Selecting a row edits it in the side panel.
- **Stock:** an add-on linked to stock shows the quantity left, in the error color at 0, and is offered as sold out when empty.
- **Rules:** price 0 or more; highest number 1 to 20; applies to at least one category or product. Deleting an add-on used in open orders is refused; it can be turned off.
- **Phone:** cards, the edit panel below the list.

## Decisions

| | Decision | Why |
|---|---|---|
| PMD-01 | Three sidebar groups instead of one product item | The brief’s grouping; master data is found without knowing which product uses it |
| PMD-02 | No global variant list | Variants differ per product in SKU, price, image and availability |
| PMD-03 | Variant attributes and custom cake option groups stay separate | Different price logic and SKU rules, see the table above |
| PMD-04 | Categories have at most two levels | Enough for a bakery menu, and a shop menu stays short on phones |
| PMD-05 | A product can be in several categories; the first is its main one | Cakes appear under both fruit and birthday; reports and breadcrumbs need one |
| PMD-06 | Tag colors are for staff; the shop shows tags as plain text filters | Tag colors would compete with the pastels that mark product types |
| PMD-07 | Tag badges are pills | Status badges are square with an icon and product types are a square swatch, so the three never look alike |
| PMD-08 | Codes lock when used; names don’t | SKUs and exports depend on codes; names should be correctable |
| PMD-09 | Variants are generated only on request, after a preview | Nothing appears or changes in a product unless someone sees it first |

## Open questions

| | Question | Assumed |
|---|---|---|
| PMD-Q1 | Should custom cake sizes reuse the “ขนาด” attribute’s options, so names match? | No, kept separate; names are checked by hand |
| PMD-Q2 | Can staff create tags from the product form? | No, managers and admins only |
| PMD-Q3 | How are Thai names turned into slugs? | Romanized automatically, editable, e.g. เค้กมะพร้าว to khek-maphrao |
| PMD-Q4 | Maximum attributes per product | 3, and at most 100 combinations |
| PMD-Q5 | Should add-ons have their own SKU? | No, they use the stock item if linked |
