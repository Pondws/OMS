# Products

What the shop sells. Four types share one list and one form, but the form asks only what the type needs.

| Page | Screens | Address |
|---|---|---|
| [Product list](#product-list) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Products) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Products-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Products-m) | /products |
| [Create or edit product](#create-or-edit-product) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm-m) | /products/new, /products/ck-str |
| [Product variants](#product-variants) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-m) | /products/ck-str/variants |

## Product list

Find a product, check its price and whether it can be sold.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Products) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Products-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Products-m)
- **Address:** /products
- **Who:** Admin, Manager. Staff and kitchen can view
- **Controls:** [Products](./20-interaction-specifications.md#products)

### Layout

| Region | Content |
|---|---|
| Header | Counts, คุณลักษณะ, สร้างสินค้า |
| Type tabs | ทั้งหมด, เค้กสำเร็จรูป, เค้กสั่งทำ, เซ็ต, เบเกอรีและอื่น ๆ |
| Filters | Search by name or SKU, category, status, availability, sort |
| Table | Photo, name and SKU, type, category, price, status, availability, last updated |

### Data shown

| Data | Example | Note |
|---|---|---|
| Price | 690–1,040 | A range when variants differ, “เริ่มต้น 690” for custom cakes |
| Availability | ขายได้ทุกวัน, เหลือ 3 วันนี้, ล่วงหน้า 2 วัน | Says what a customer would experience, not a stock number alone |

### Rules

- Bulk actions: เปิดขาย, ปิดขาย, เพิ่มแท็ก, ส่งออก.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “ยังไม่มีสินค้า” with the four types to start from

### Tablet and phone

- **768 to 1023px:** Category and last updated leave the table.
- **Below 768px:** Photo cards with name, type, price and status.

## Create or edit product

Describe a product once, for both the shop and the kitchen.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm-m)
- **Address:** /products/new, /products/ck-str
- **Who:** Admin, Manager
- **Controls:** [Product form](./20-interaction-specifications.md#product-form)

### Layout

| Region | Content |
|---|---|
| Section menu | Jumps between sections and marks those with errors |
| 1 Basic information | Name, main SKU |
| 2 Description | Short and long |
| 3 Images | First image is the cover. Order by dragging or with buttons |
| 4 Product type | Four choices. Decides which sections below appear |
| 5 Categories and tags | Categories from a tree, the first is the main one. Tags as chips, searched or created inline. See [product master data](./product-master-data/06-product-variant-integration.md#product-form) |
| 6 Pricing | Start price, price before discount, estimated cost with the resulting margin |
| 7 Variants | Attributes and options used, number of variants, price range, and a link to the variant page |
| 8 Customization | Cake template or option groups, only for types that can be customized |
| 9 Add-ons | Chosen from the shop's add-ons, which hold price and stock |
| 10 Availability | Days in advance, limit per day, selling days |
| 11 Storefront and SEO | Address, search title, visibility |
| Side column | On sale, featured, a small storefront preview, and what is missing before it can be sold |

### Rules

- Changing the type later keeps the answers of hidden sections until the product is saved, and lists what will be lost.
- A product can be saved as a draft with only a name. Selling needs a cover image, a price and allergens, unless the shop turns the last one off.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** List of problems on top, each linking to its field. Section menu shows a count
- **Success:** Toast “บันทึกแล้ว” with ดูหน้าร้าน

### Tablet and phone

- **768 to 1023px:** Section menu becomes a row of tabs; preview goes last.
- **Below 768px:** One column in the same order. The section tabs scroll sideways and follow the page. Save stays at the bottom.

## Product variants

Turn the shop's variant attributes into this product's own variants, each with SKU, price, image and availability.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-m)
- **Address:** /products/ck-str/variants
- **Who:** Admin, Manager
- **Controls:** [Product variants](./20-interaction-specifications.md#product-variants)

### Layout

| Region | Content |
|---|---|
| Attributes used | Attributes chosen from master data, and which of their options this product uses. Count of combinations, exclusions and variants |
| Not sold | Combinations this product can't make, each with the reason |
| Without image | How many variants fall back to the product's cover image |
| Variant table | Order, name, values, SKU, price, compare-at price, image, availability, status. Bulk bar when rows are selected |

### Rules

- The product never creates attributes or options itself. It picks from master data, see [product master data](./product-master-data/06-product-variant-integration.md).
- Variants are created only when someone presses สร้างตัวเลือก, after seeing what is new, kept and excluded. Existing SKUs and prices never change by themselves.
- Image rule: the variant's own image, else the product's cover with the note “ภาพตัวอย่าง”. The variant name always sits beside the image.
- There is exactly one default variant, and it must be on sale.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** Duplicate SKU, or a combination that already exists or is excluded, is named before saving

### Tablet and phone

- **768 to 1023px:** Table drops values and compare-at price.
- **Below 768px:** Each variant is a card that opens its own edit sheet.

## Dialogs

Screens: [VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs). Controls: [Product variants](./20-interaction-specifications.md#product-variants).

- Generate variants: new, kept and excluded, with the starting price of new ones.
- Bulk price: set, add baht or add percent, before and after.
- Add one variant: refuses duplicates and excluded combinations.
- Remove an option from the product: says what happens to each variant.
- Delete a variant: kept in old orders.
