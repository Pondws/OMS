# Responsive guidelines for master data

Follows [21-responsive-guidelines](../21-responsive-guidelines.md). This file covers what is particular to master data.

| | Phone 320–767px | Tablet 768–1023px | Desktop 1024px and up |
|---|---|---|---|
| Lists | Cards | Table with fewer columns | Full table |
| Category tree | Indented cards | Tree with handles | Tree with handles |
| Reordering | ย้ายขึ้น and ย้ายลง buttons, 44px | Drag or buttons | Drag or buttons |
| Category form | Full screen | Drawer 70% | Drawer 560px |
| Tag and option dialogs | Full screen, save above the keyboard | Centered | Centered |
| Attribute detail | One column | One column | Settings left, options right |
| Pickers | Full-screen sheet | Popover | Popover |
| Variant table | Cards opening an edit sheet | Values and compare-at hidden | All columns |
| Bulk actions | เลือก in the header, then a bottom bar | Bar above the table | Bar above the table |

## Table responsive behavior

| Table | Leaves first on tablet | Phone card shows |
|---|---|---|
| Categories | Slug, last updated | Image, name, parent, products, status |
| Tags | Color, created date | Badge, products, status |
| Attributes | Code, last updated | Name, display type, options, products, status |
| Options | – | Name, label, usage, arrows, edit |
| Add-ons | Stock item | Name, applies to, price, status |
| Variants | Values, compare-at price | Image, name, SKU, availability, price, status |

## Mobile form layouts

- One column in the same order as desktop. Preview cards move below the fields.
- Codes and slugs use the latin keyboard; prices the number keyboard.
- Color swatches and image choices are 44px with 8px between.
- Save and cancel stay at the bottom, above the keyboard.

## Modal and drawer behavior

- A drawer is full screen on phone, with its own back button and address.
- A dialog that asks a question becomes a bottom sheet; a dialog with a form becomes full screen.
- Inline creation from the product form opens over it and returns to the same scroll position.

## Attribute option editing on mobile

Options are cards with up and down arrows instead of drag handles, and an edit button that opens the option full screen. Used options show their usage on the card, so the warning in the dialog is no surprise.

## Variant combination table on smaller screens

On tablet the values and compare-at price columns leave; the variant name already contains the values. On phone each variant is a card; selection for bulk actions starts from เลือก, and each card opens a full-screen edit sheet. Generation preview and bulk price dialogs become full screen.

Screens: [Categories-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories-m), [CategoryForm-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm-m), [Tags-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags-m), [Attributes-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes-m), [AttributeDetail-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-m), [AddOns-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AddOns-m), [Variants-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-m), [VariantEdit-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit-m), [ProductForm-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm-m), and for tablet [Categories-t](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories-t), [AttributeDetail-t](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-t), [Variants-t](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants-t).
