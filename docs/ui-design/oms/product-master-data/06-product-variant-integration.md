# Product variant integration

How the product form and the variant page use master data. Controls: [Product variants](./08-master-data-interactions.md#product-variants).

## Product form

[Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm-m) · Pickers: [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers)

| Section | Uses | How |
|---|---|---|
| หมวดและแท็ก | Categories | CategorySelector: a tree with search, several choices, the first is the main category and has a star. Inactive categories are disabled. สร้างหมวดใหม่ opens a small dialog without leaving the form |
| หมวดและแท็ก | Tags | TagSelector: type to search, Enter to choose, chips with ×. No match offers สร้างแท็ก “…”, a dialog with name, color and preview; the new tag is chosen when it closes |
| ตัวเลือกและราคา | Variant attributes | Summary of attributes and options used, number of variants and price range, and จัดการตัวเลือก |
| ของเสริม | Add-ons | Chosen from the shop’s add-ons, which hold price and stock |

Links จัดการหมวดและแท็ก and จัดการคุณลักษณะ open master data in a new tab, so the form keeps what was typed. Inline creation is limited to name and color (tags) or name and parent (categories); everything else is set in master data.

## Product variants

[Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-m) · Address /products/ck-str/variants

| Region | Content |
|---|---|
| Header | “ตัวเลือกและราคา”, product name, number of variants and how many are on sale; กลับไปที่สินค้า, บันทึก |
| Attributes used | One block per attribute: options as chips, ticked ones used by this product; order and remove buttons. Summary: 3 × 3 = 9 แบบ · ไม่ขาย 2 · มีอยู่ 7 · ยังไม่สร้าง 0. Buttons: สร้างตัวเลือก, เพิ่มคุณลักษณะ, จัดการคุณลักษณะ |
| Not sold | Excluded combinations struck through, each with a reason |
| Without image | How many variants use the product cover |
| Bulk bar | Selection count, แก้ราคา, เปิดขาย, ปิดขาย, ลบ; เพิ่มทีละแบบ on the right |
| Variant table | Columns below |


| Column | Example | Rule |
|---|---|---|
| Select | Check box | – |
| Order | Drag handle | Order customers see |
| Variant name | 1 ปอนด์ วานิลลา, with ค่าเริ่มต้น | Opens the edit drawer |
| Selected attribute values | ขนาด: 1 ปอนด์, รสชาติ: วานิลลา | Hidden on tablet |
| SKU | CK-STR-1V | Product SKU plus option values |
| Price | ฿690 | – |
| Compare-at price | ฿790 struck through | Optional; hidden on tablet |
| Image | Thumbnail, or a dashed box | Dashed box means the product cover is used |
| Availability | ทุกวัน, เฉพาะ ศ–อา, ล่วงหน้า 1 วัน, หมดวันนี้ | Product-specific |
| Status | เปิดใช้งาน, ปิดใช้งาน | – |
| Menu | Edit, make default, duplicate, delete | – |

Sample: เค้กสตรอว์เบอร์รี with sizes 1, 2 and 3 ปอนด์ and flavors วานิลลา, ช็อกโกแลต and สตรอว์เบอร์รี: 9 combinations, 2 excluded because the 3 pound tin only takes vanilla sponge, 7 variants, 6 on sale.

### Generating variants

1. Choose attributes from master data (at most 3) and tick the options this product can make.
2. Add combinations it can’t make to “ชุดที่ไม่ขาย”, with a reason.
3. สร้างตัวเลือก shows a preview ([VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs)): new variants with their proposed SKU and price, existing ones kept unchanged, excluded ones not created.
4. Only the new ones are added. They start off sale unless the person turns that on, so a price or image can be checked first.

Nothing is generated automatically, and existing variants never change by generating again. More than 100 combinations is refused with advice.

### Editing variants

- **Edit one:** drawer ([Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit-m)) with values (read-only), name, SKU, price, compare-at price, image, availability, on sale and default.
- **Add individual variant:** pick one option per attribute. Duplicates are refused; an excluded combination can be added only after removing the exclusion.
- **Bulk price:** set a price, or add baht or percent, with before and after for every row.
- **Bulk status:** on sale or off sale; the default can’t be turned off.
- **Default:** exactly one, and it must be on sale.
- **Reorder:** drag, or ย้ายขึ้น and ย้ายลง in the menu.
- **Delete:** refused for variants in open orders, which are turned off instead. Deleted variants stay in old orders with their name, price and SKU; the SKU can’t be reused.
- **Untick an option:** the dialog says which variants are deleted and which, having open orders, are turned off and kept.

### Images

The variant’s own image if it has one; otherwise the product’s cover, marked “ภาพตัวอย่าง” in the shop. An image is chosen from the product’s images or uploaded. The variant name always sits beside the picture.

### Availability

Each variant follows the product (days in advance, daily limit, selling days) or sets its own. Sold out today shows in the warning color in the table.

## States

| State | What the person sees |
|---|---|
| No attributes | “สินค้านี้ขายแบบเดียว” with เพิ่มคุณลักษณะ; the product has one hidden default variant |
| Options chosen, nothing generated | Summary says ยังไม่สร้าง 9; สร้างตัวเลือก becomes the main button |
| Generating | Button shows progress; rows appear highlighted |
| Validation | Duplicate SKU marked on both rows; compare-at not above price |
| Attribute deactivated in master data | Block shows ปิดใช้งาน; existing variants stay; no new options can be ticked |


## Tablet and phone

- **Tablet:** [Variants-t](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-t). Values and compare-at price leave the table; everything else stays.
- **Phone:** [Variants-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-m). Attribute blocks stack. Each variant is a card with image, name, SKU, availability, price and status, opening a full-screen edit sheet ([VariantEdit-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit-m)). Bulk actions start from เลือก in the header.
