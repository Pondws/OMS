# Master data components

15 components. All of them are built from the shared OMS components in [18-design-system-components.md](../18-design-system-components.md) and the tokens in [02-design-tokens.md](../../02-design-tokens.md); none adds a new color or size.

Every component also has the shared states in [22](../22-ui-states-accessibility.md): default, hover, focus, disabled, loading and error. Tables below list only what is particular to each.

## MasterDataTable

Seen on [Categories](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories). Builds on: Data Table.

|  |  |
|---|---|
| **Purpose** | List master data with the same search, filter, sort, order and actions everywhere |
| **Variants** | Flat; tree (categories); orderable with drag handles; selectable with bulk bar |
| **Props and content** | Columns with widths, rows, actions per row, empty and no-match text, optional tree level per row |
| **Interaction states** | Loading skeleton, empty, no results, error, row hover, selected, reordering, read only |
| **Validation** | Reorder only among siblings and only in display-order sort; bulk actions skip rows they can't apply to and say so |
| **Responsive** | Less important columns leave below 1024px; cards below 768px, children indented under their parent |

## MasterDataForm

Seen on [CategoryForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm). Builds on: Form Section, Drawer, Dialog.

|  |  |
|---|---|
| **Purpose** | One layout for creating and editing any master data item |
| **Variants** | Drawer (category), dialog (tag, option), page (attribute) |
| **Props and content** | Title, fields, preview, usage note, footer with delete, cancel and save |
| **Interaction states** | New, editing, changed, saving, saved, has errors, read only |
| **Validation** | Errors listed on top and under each field; name and slug or code checked for duplicates when leaving the field and again on save |
| **Responsive** | Drawer and page become full screen on phone; footer stays above the keyboard |

## CategoryTreeSelect

Seen on [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs). Builds on: Combobox.

|  |  |
|---|---|
| **Purpose** | Choose a parent category without making a loop or a third level |
| **Variants** | Single choice |
| **Props and content** | Tree, search, the category being edited, maximum depth |
| **Interaction states** | Open, searching, item disabled with reason |
| **Validation** | Itself, its children and second-level items are disabled, each with the reason |
| **Responsive** | Bottom sheet with full-width rows on phone |

## CategorySelector

Seen on [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers). Builds on: Multi-select, Combobox.

|  |  |
|---|---|
| **Purpose** | Assign categories to a product |
| **Variants** | Multiple with a main category |
| **Props and content** | Tree, chosen categories, main category, create link |
| **Interaction states** | Empty, chosen, main marked, inactive disabled, creating |
| **Validation** | At least one category to sell; the first chosen is the main one and can be changed from the chip menu |
| **Responsive** | Chips wrap; tree opens as a full-screen sheet |

## TagSelector

Seen on [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers). Builds on: Multi-select.

|  |  |
|---|---|
| **Purpose** | Assign several tags quickly, or create one |
| **Variants** | Search with chips |
| **Props and content** | Tags, chosen tags, typed text |
| **Interaction states** | Typing, results, no result with create, chosen |
| **Validation** | Inactive tags hidden; up to 10 tags per product |
| **Responsive** | Chips wrap; results as a sheet |

## TagBadge

Seen on [Tags](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags). Builds on: New for master data. Pill shape keeps it apart from status badges (square) and product types (swatch).

|  |  |
|---|---|
| **Purpose** | Show a tag the same way everywhere |
| **Variants** | Plain, removable (×), in a list |
| **Props and content** | Name, color |
| **Interaction states** | Default, focus on ×, inactive (muted) |
| **Validation** | – |
| **Responsive** | Never truncates; wraps to the next line instead |

## ColorPicker

Seen on [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs). Builds on: Radio Group.

|  |  |
|---|---|
| **Purpose** | Pick a readable color |
| **Variants** | Preset swatches, custom hex |
| **Props and content** | Eight presets, chosen color, hex |
| **Interaction states** | Selected (ring and check), custom open, too dark |
| **Validation** | Text on the color must reach 4.5:1; otherwise the closest readable tint is offered |
| **Responsive** | Swatches 44px with 8px gaps on touch |

## VariantAttributeSelector

Seen on [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants). Builds on: Radio Group, Multi-select.

|  |  |
|---|---|
| **Purpose** | Choose attributes and their options for one product |
| **Variants** | Card in the variant page; summary in the product form |
| **Props and content** | Attributes from master data, options chosen per product, counts of combinations |
| **Interaction states** | No attribute, chosen, option chosen, option in use, over the limit |
| **Validation** | At most 3 attributes; at least one option each; unchecking a used option asks first |
| **Responsive** | Attribute blocks stack; chips wrap |

## VariantOptionEditor

Seen on [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs). Builds on: Dialog, Text Input, Image Uploader.

|  |  |
|---|---|
| **Purpose** | Create or edit one option |
| **Variants** | Add, edit, edit while in use |
| **Props and content** | Name, value, label, image, color, status, usage |
| **Interaction states** | New, changed, locked value, in use warning |
| **Validation** | Value locked once used; image or color required by the display type |
| **Responsive** | Full-screen dialog on phone |

## VariantOptionList

Seen on [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail). Builds on: Data Table.

|  |  |
|---|---|
| **Purpose** | List and order the options of one attribute |
| **Variants** | Table, phone cards |
| **Props and content** | Order, name, label, value, image or color, usage, status, actions |
| **Interaction states** | Reordering, unused, in use, inactive |
| **Validation** | Drag or arrows; status switch asks when the option is used |
| **Responsive** | Cards with up and down arrows; no dragging on touch |

## VariantDisplayPreview

Seen on [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail). Builds on: Product Card.

|  |  |
|---|---|
| **Purpose** | Show what customers will see for a display type |
| **Variants** | Dropdown, radio, color swatch, image swatch, button |
| **Props and content** | Display name, active options, chosen display type |
| **Interaction states** | Default, one option chosen, trying another type |
| **Validation** | Missing images or colors are shown as gaps with a warning |
| **Responsive** | Same |

## VariantCombinationTable

Seen on [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants). Builds on: Data Table, Drawer.

|  |  |
|---|---|
| **Purpose** | Manage the variants of one product |
| **Variants** | Table with bulk bar; phone cards; generate preview |
| **Props and content** | Variants with name, values, SKU, price, compare-at price, image, availability, status, default; excluded combinations |
| **Interaction states** | Not generated, new, selected, default, no image, sold out today, off, duplicate SKU |
| **Validation** | SKU unique; price above 0; compare-at higher than price; one default that is on sale |
| **Responsive** | Values and compare-at price leave below 1024px; cards that open an edit sheet below 768px |

## MasterDataStatusBadge

Seen on [Categories](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories). Builds on: Status Badge.

|  |  |
|---|---|
| **Purpose** | Active or inactive |
| **Variants** | เปิดใช้งาน, ปิดใช้งาน |
| **Props and content** | Status |
| **Interaction states** | One look per status |
| **Validation** | – |
| **Responsive** | Same |

## DeleteConfirmationDialog

Seen on [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs). Builds on: Confirmation Dialog.

|  |  |
|---|---|
| **Purpose** | Confirm deleting an unused item |
| **Variants** | Plain, with redirect note |
| **Props and content** | Name, what happens, what can't be undone |
| **Interaction states** | Default, deleting, failed |
| **Validation** | Focus starts on the safe button; the delete button names the item type |
| **Responsive** | Bottom sheet, safe choice below |

## InUseWarningDialog

Seen on [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs). Builds on: Dialog, Alert.

|  |  |
|---|---|
| **Purpose** | Explain why an item can't simply be changed or deleted, and offer what is possible |
| **Variants** | Can't delete, delete with move, deactivate with choices, edit that reaches products |
| **Props and content** | Item, usage counts, first products, choices, consequence for orders |
| **Interaction states** | Default, choice made, working |
| **Validation** | A choice is required before the action button works |
| **Responsive** | Full-screen on phone, list scrolls |
