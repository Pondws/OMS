# Master data user flows

14 flows. Round boxes start and end a flow, diamonds are questions. Each step lists trigger, UI response and feedback; every control is specified in [08](./08-master-data-interactions.md).

| | Flow | Who | Screens |
|---|---|---|---|
| PM-01 | [Create Category](#pm-01-create-category) | Manager, admin | [Categories](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories), [CategoryForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm), [MasterStates](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterStates) |
| PM-02 | [Edit Category](#pm-02-edit-category) | Manager, admin | [Categories](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories), [CategoryForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm), [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs) |
| PM-03 | [Create Tag](#pm-03-create-tag) | Manager, admin; staff from the product form if allowed | [Tags](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs) |
| PM-04 | [Edit Tag](#pm-04-edit-tag) | Manager, admin | [Tags](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs) |
| PM-05 | [Create Variant Attribute](#pm-05-create-variant-attribute) | Manager, admin | [Attributes](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes), [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail) |
| PM-06 | [Add Variant Options](#pm-06-add-variant-options) | Manager, admin | [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs) |
| PM-07 | [Edit Variant Options](#pm-07-edit-variant-options) | Manager, admin | [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs) |
| PM-08 | [Reorder Variant Options](#pm-08-reorder-variant-options) | Manager, admin | [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail) |
| PM-09 | [Delete Master Data](#pm-09-delete-master-data) | Manager, admin | [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs) |
| PM-10 | [Assign Category to Product](#pm-10-assign-category-to-product) | Manager, admin | [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers) |
| PM-11 | [Assign Tags to Product](#pm-11-assign-tags-to-product) | Manager, admin | [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs) |
| PM-12 | [Assign Variant Attributes to Product](#pm-12-assign-variant-attributes-to-product) | Manager, admin | [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers), [ProductDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductDialogs) |
| PM-13 | [Generate Product Variants](#pm-13-generate-product-variants) | Manager, admin | [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs) |
| PM-14 | [Edit Product-specific Variants](#pm-14-edit-product-specific-variants) | Manager, admin | [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [VariantEdit](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit), [VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs) |

## Wireflow

How the screens lead to each other. Dialogs open over the screen they start from.

```mermaid
flowchart LR
  P[Products] --> PF[Product form]
  PF -->|เลือกจากรายการ| PK[Pickers: category, tag, attribute]
  PK -->|สร้างแท็กใหม่| IT[Inline create]
  PF -->|จัดการตัวเลือก| V[Product variants]
  V -->|row| VE[Edit variant drawer]
  V -->|สร้างตัวเลือก, แก้ราคา, เพิ่มทีละแบบ| VD[Variant dialogs]
  PF -->|จัดการหมวดและแท็ก| C[Categories]
  V -->|จัดการคุณลักษณะ| A[Attributes]
  C -->|row, สร้างหมวดหมู่| CF[Category drawer]
  CF -->|ลบ| MD[Delete and in-use dialogs]
  T[Tags] -->|row, สร้างแท็ก| TD[Tag dialog]
  A -->|row, สร้างคุณลักษณะ| AD[Attribute detail]
  AD -->|เพิ่มตัวเลือก, edit| OD[Option dialogs]
  AD -->|ปิดใช้งาน| MD
```

## PM-01 Create Category

- **Who:** Manager, admin
- **Screens:** [Categories](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories), [CategoryForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm), [MasterStates](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterStates)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | สร้างหมวดหมู่ on the list | Drawer opens, name focused | – |
| 2 | Type the name เค้กมะพร้าว | Slug follows: khek-maphrao; preview shows หน้าแรก › เค้กมะพร้าว | Counter updates |
| 3 | Choose the parent เค้ก | Tree opens; invalid parents are disabled with reasons | Preview path becomes หน้าแรก › เค้ก › เค้กมะพร้าว |
| 4 | Add an image and description, keep it active | Preview updates | – |
| 5 | บันทึก | Name and slug checked again | Toast “บันทึก ‘เค้กมะพร้าว’ แล้ว”; the new row is highlighted in the tree |

```mermaid
flowchart TD
A([สร้างหมวดหมู่]) --> B[Name]
B --> C[Slug follows the name]
C --> D{Edit slug?}
D -->|Yes| E[Slug marked as edited]
D -->|No| F
E --> F[Choose parent]
F --> G{Loop or third level?}
G -->|Yes| H[Option disabled with reason] --> F
G -->|No| I[Save]
I --> J{Name or slug taken?}
J -->|Yes| K[Error under the field, focus there] --> B
J -->|No| L([Saved, row highlighted])
```

**Other paths**

- Leaving with changes asks แก้ไขต่อ or ออกโดยไม่บันทึก.
- A name used in another parent is allowed; the same name in the same parent is not.

## PM-02 Edit Category

- **Who:** Manager, admin
- **Screens:** [Categories](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories), [CategoryForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm), [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | Row on the list | Drawer opens with the category and how many products use it | – |
| 2 | Change the name | Info note: 8 products will show the new name, old orders keep the old one | – |
| 3 | Change the slug of an active category | Note: the old address will redirect | – |
| 4 | Change the parent to one with children | Children move with it; disabled if it would make a third level | – |
| 5 | บันทึก | Saved | Toast with ดูในหน้าร้าน |

**Other paths**

- Turning it off opens the impact dialog: products left without an active category are named.
- Someone else saved meanwhile: the drawer says who, and shows both versions before saving.

## PM-03 Create Tag

- **Who:** Manager, admin; staff from the product form if allowed
- **Screens:** [Tags](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | สร้างแท็ก | Dialog opens | – |
| 2 | Type คริสต์มาส | Preview shows the badge in a list and in the product form | – |
| 3 | Pick a color, or a custom color | Too dark a custom color is refused with a lighter suggestion | – |
| 4 | สร้างแท็ก | Duplicate names are refused with a link to the existing tag | Toast; the tag is in the list |

**Other paths**

- From the product form the same dialog opens with the typed name, and the new tag is chosen when it closes.

## PM-04 Edit Tag

- **Who:** Manager, admin
- **Screens:** [Tags](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | Row on the list | Dialog with the tag and its number of products | – |
| 2 | Change name or color | Preview updates; products show the change after saving | – |
| 3 | Turn it off | Says it stays on its 9 products but can’t be added to new ones | – |
| 4 | บันทึก | Saved | Toast |

**Other paths**

- Delete instead: see Delete Master Data.

## PM-05 Create Variant Attribute

- **Who:** Manager, admin
- **Screens:** [Attributes](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes), [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | สร้างคุณลักษณะ | Empty detail page | – |
| 2 | Name ขนาด, code SIZE, display name เลือกขนาด | Code is checked for duplicates when leaving the field | – |
| 3 | Choose display type ปุ่มเลือก | Preview redraws | – |
| 4 | Add options (PM-06) | Rows appear | – |
| 5 | บันทึก | Needs at least one option | Toast; back to the list |

```mermaid
flowchart TD
A([สร้างคุณลักษณะ]) --> B[Name, code, display name]
B --> C[Display type]
C --> D{Color or image type?}
D -->|Yes| E[Every option needs a color or image]
D -->|No| F
E --> F[Add options]
F --> G{At least one option?}
G -->|No| F
G -->|Yes| H([Saved, can be used by products])
```

**Other paths**

- An attribute that duplicates a custom cake question is allowed; the page explains the difference (SKU and price per variant against price added per answer).

## PM-06 Add Variant Options

- **Who:** Manager, admin
- **Screens:** [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | เพิ่มตัวเลือก | Dialog with the fields the display type needs | – |
| 2 | Name, value, label, color or image | Value proposed from the name; swatch or picture previews | – |
| 3 | เพิ่มตัวเลือก | Row appears at the end | Note: not added to any product until a product chooses it |

**Other paths**

- Value already used in this attribute: error under the field.

## PM-07 Edit Variant Options

- **Who:** Manager, admin
- **Screens:** [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | Pencil on an option | Dialog; used options show a warning with the number of variants and products | – |
| 2 | Change name or label | Previous label shown below | – |
| 3 | Value field | Locked when used, with the reason | – |
| 4 | บันทึกให้ 17 สินค้า | Saved | Toast; product pages show the new label, SKUs, prices and orders don’t change |

```mermaid
flowchart TD
A([Edit option]) --> B{Used by variants?}
B -->|No| C[Edit freely] --> F
B -->|Yes| D[Warning: how many variants and products]
D --> E[Value locked; name, label, image, color editable]
E --> F[Save]
F --> G([Products show the new label. SKUs, prices and orders unchanged])
```

**Other paths**

- Deactivating a used option: choose to stop new use only, or also turn off the variants that use it.

## PM-08 Reorder Variant Options

- **Who:** Manager, admin
- **Screens:** [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | Drag an option, or press its arrow | Gap opens; position is announced | – |
| 2 | Drop | Order saved with the page | Toast with เลิกทำ after saving |
| 3 | บันทึก | New order is the default for products that haven’t ordered their own variants | – |

**Other paths**

- A product that reordered its variants keeps its own order.

## PM-09 Delete Master Data

- **Who:** Manager, admin
- **Screens:** [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | ลบ from a row menu or a form | The system checks usage first | – |
| 2 | Unused | Delete confirmation, focus on the safe choice | Toast after deleting |
| 3 | Category with products | Move dialog: choose where products go | Toast with the number moved |
| 4 | Tag in use | Dialog lists products; offers ปิดใช้งานแทน or remove from all | Toast |
| 5 | Attribute or option in use | Can’t be deleted; offers ปิดใช้งานแทน and links to the products | – |

```mermaid
flowchart TD
A([Delete]) --> B{Used?}
B -->|No| C[Confirm] --> Z([Deleted])
B -->|Yes| D{Type}
D -->|Category| E[Move products to another category] --> Z
D -->|Tag| F[Remove from products after confirming] --> Z
D -->|Attribute or option| G[Can't delete]
G --> H[Deactivate instead]
H --> I{Also turn off existing variants?}
I -->|No| J([Inactive, variants keep selling])
I -->|Yes| K([Inactive, listed variants off])
```

**Other paths**

- Orders never change: they store the names, prices and SKUs they were placed with.
- A category with children must have them moved or deleted first.

## PM-10 Assign Category to Product

- **Who:** Manager, admin
- **Screens:** [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | Category field in หมวดและแท็ก | Tree opens with search | – |
| 2 | Choose เค้กผลไม้, then เค้กวันเกิด | First becomes the main category, marked with a star | Chips appear |
| 3 | Missing category: สร้างหมวดใหม่ | Small dialog inside the form | New category chosen |
| 4 | บันทึก the product | – | Toast |

**Other paths**

- Main category changed from the chip menu.
- No category: the product can be saved as a draft but not put on sale.

## PM-11 Assign Tags to Product

- **Who:** Manager, admin
- **Screens:** [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers), [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | Type in the tag field | Matching tags listed | – |
| 2 | Enter or click | Tag chip appears | – |
| 3 | No match: สร้างแท็ก “คริส…” | Inline dialog with the name filled in | Tag created and chosen; the form keeps its content |
| 4 | × on a chip | Tag removed | – |

**Other paths**

- Inactive tags are not offered, but stay on products that already have them, marked as inactive.

## PM-12 Assign Variant Attributes to Product

- **Who:** Manager, admin
- **Screens:** [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers), [ProductDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | เพิ่มคุณลักษณะ | List of master data attributes | – |
| 2 | Choose รสชาติ | Its options appear as chips, none ticked | – |
| 3 | Tick วานิลลา, ช็อกโกแลต, สตรอว์เบอร์รี | Summary: 3 × 3 = 9 combinations | Count announced |
| 4 | Nothing is created yet | Button สร้างตัวเลือก becomes primary | – |

**Other paths**

- Attribute not there: จัดการคุณลักษณะ opens master data in a new tab; the list refreshes when the person comes back.
- More than 3 attributes: refused with the reason.

## PM-13 Generate Product Variants

- **Who:** Manager, admin
- **Screens:** [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | Add combinations that can’t be made to ชุดที่ไม่ขาย, with a reason | They are struck through | – |
| 2 | สร้างตัวเลือก | Preview: new, kept, excluded | – |
| 3 | Choose the starting price and whether new ones go on sale | – | – |
| 4 | สร้าง 2 ตัวเลือก | New rows appear, highlighted | Toast with เลิกทำ |

```mermaid
flowchart TD
A([สร้างตัวเลือก]) --> B[All combinations of chosen options]
B --> C{Excluded?}
C -->|Yes| D[Skipped, listed]
C -->|No| E{Already a variant?}
E -->|Yes| F[Kept with its SKU, price and image]
E -->|No| G[New, SKU from codes, starting price]
D --> H[Preview]
F --> H
G --> H
H -->|Confirm| I([Only new variants are added])
```

**Other paths**

- Over 100 combinations: refused, with advice to use fewer options or an option group in custom cakes.
- A new SKU that already exists elsewhere gets a number added and is flagged.

## PM-14 Edit Product-specific Variants

- **Who:** Manager, admin
- **Screens:** [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [VariantEdit](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit), [VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs)

| Step | Trigger | UI response | Feedback |
|---|---|---|---|
| 1 | Click a row | Drawer with name, values, SKU, price, image, availability | – |
| 2 | Change price, compare-at price or image | Without an image, the product cover is used and marked | – |
| 3 | Set its own availability | Days in advance and daily limit | – |
| 4 | บันทึก | Row updates | Toast |
| 5 | Select rows, แก้ราคา | Before and after for each | Toast with เลิกทำ |
| 6 | Untick an option used by variants | Dialog says which are deleted and which turned off | Toast |

**Other paths**

- Delete a variant with open orders: refused; it is turned off instead.
- The default variant can’t be turned off until another is chosen.
