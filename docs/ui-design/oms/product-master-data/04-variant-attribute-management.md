# Variant attribute management

The shared questions that product variants answer: ขนาด, รสชาติ, สีครีม, ทรง, จำนวนชิ้น. Options are managed inside each attribute, see [05](./05-variant-option-management.md).

## Variant attribute list

[Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes-m) · Address /products/attributes · Controls: [Attribute list](./08-master-data-interactions.md#attribute-list)

| Region | Content |
|---|---|
| Header | “6 คุณลักษณะ”, a line explaining that products choose and generate their own variants, สร้างคุณลักษณะ |
| Explainer | Three boxes: attribute, option, product variant, with an example of each |
| Toolbar | Search by name or code, display type, status, sort by most used |
| Table | One row per attribute |
| Note | Custom cake questions live in เค้กสั่งทำ, with the reason |


| Column | Example |
|---|---|
| Attribute name, with the name customers see | ขนาด · ลูกค้าเห็น: เลือกขนาด |
| Attribute code | SIZE |
| Display type | Icon and word: ปุ่มเลือก |
| Number of options | 5 |
| Number of products using it | 18 |
| Status | เปิดใช้งาน |
| Last updated | 20 ธ.ค. |

**Sorting:** most used (default), name, last updated. Attributes are few, so there is no pagination until there are more than 20.

## Create or edit attribute

[Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-m) · Page · Controls: [Attribute detail](./08-master-data-interactions.md#attribute-detail)

Left column: attribute settings and the customer preview. Right column: options ([05](./05-variant-option-management.md)) and the products that use it.

| Field | Required | Rules | Example |
|---|---|---|---|
| Attribute name | Yes | Up to 40 characters, unique | ขนาด |
| Attribute code | Yes | A–Z, 0–9, underscore, up to 20, unique. Locked once a product uses it | SIZE |
| Display name | Yes | The question in the shop, up to 40 characters | เลือกขนาด |
| Display type | Yes | One of five, below | ปุ่มเลือก |
| Description | No | Help under the question, up to 200 characters | จำนวนที่โดยประมาณ |
| Status | Yes | Inactive attributes can’t be added to products | เปิดใช้งาน |


### Display types

| Type | Thai label | Best for | Option needs |
|---|---|---|---|
| Dropdown | รายการเลื่อน | Many options, such as จำนวนชิ้น | Label |
| Radio | ตัวเลือกวงกลม | 2 to 4 options with a description | Label |
| Color swatch | สี | สีครีม | Color value; the name is always shown beside the swatch |
| Image swatch | รูปภาพ | ทรง | Image; the label is shown under it |
| Button selection | ปุ่มเลือก | ขนาด, รสชาติ | Label |

Changing the display type of an attribute in use asks first and names the number of product pages that change ([MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs)). Prices, SKUs and variants are not affected.

## Activate, deactivate, delete

- **Deactivate:** dialog with two choices: stop new use only (existing variants keep selling), or also turn off the variants that use it, with the count.
- **Delete:** only when no product uses it. Otherwise the dialog lists products and offers ปิดใช้งานแทน.

## States

| State | What the person sees |
|---|---|
| Empty | “ยังไม่มีคุณลักษณะ” with the three-level explainer and สร้างคุณลักษณะ |
| New attribute | Saving is refused until it has one option |
| Validation | Code taken or locked; color or image type with options missing them |
| Read only | Fields shown as text; buttons disabled with the reason |


## Tablet and phone

- **Tablet:** [AttributeDetail-t](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-t). One column: settings, preview, options, products.
- **Phone:** [Attributes-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes-m) and [AttributeDetail-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-m). Cards in the list; detail in one column with save at the bottom.
