# Master data interactions

112 controls on the product master data screens and the product variant screens. Each row gives trigger, action, UI response, validation, navigation, success feedback, error feedback and confirmation.

Rules shared with the rest of the OMS (lists, forms, dialogs, undo) are in [20-interaction-specifications.md](../20-interaction-specifications.md); this file adds what is particular to master data.

- **–** means nothing applies.
- **Same page** means the address does not change.
- Saving master data that is used by products always says how many products change before it happens. Nothing about an existing product, variant or order changes without that step.

## Category list

Screens: [Categories](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories), [MasterStates](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterStates)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Create category (สร้างหมวดหมู่)** | Click, or Enter | Opens an empty category | Drawer slides in from the right; focus in the name | – | Drawer over the list, address /products/categories/new | – | Opens with its own error and ลองอีกครั้ง | – |
| **Search (ชื่อหรือ slug)** | Type | Filters by name or slug after 300 ms | Matching children show with their parent greyed above them; the match is highlighted | Any length | Same page, address keeps the query | Result count announced | Message under the field | – |
| **Status filter** | Click, or arrow keys | Shows active, inactive or both | Chip appears, rows reload | – | Same page | Result count announced | Previous choice stays; message beside it | – |
| **Parent filter** | Click, or arrow keys | Shows one main category and its children | Chip appears | – | Same page | Result count announced | Previous choice stays; message beside it | – |
| **Sort (เรียง: ลำดับที่แสดง)** | Click, or arrow keys | Display order, name, number of products or last updated | Any sort other than display order hides the drag handles and flattens the tree | – | Same page | – | Previous choice stays; message beside it | – |
| **View (ลำดับชั้น, รายการ)** | Click, or arrow keys | Tree with indents, or a flat list with a parent column | Switches layout; remembered on this device | – | Same page | – | Previous choice stays; message beside it | – |
| **Drag handle, or menu ย้ายขึ้น and ย้ายลง** | Drag, or button or menu | Changes the display order among siblings | Gap opens where it will land; a child can't be dropped outside its parent | Only among siblings. Moving to another parent is done in the form | Same page | “เรียงใหม่แล้ว” with เลิกทำ; order announced | Returns to its place; toast says why | – |
| **Row or category name** | Click, or Enter | Opens the category | Drawer with the category filled in | – | Address /products/categories/fruit-cakes | – | Opens with its own error and ลองอีกครั้ง | – |
| **Row menu: edit, activate or deactivate, delete** | Click, or Enter | Lists the actions this role may use | Menu; delete is last and red | Delete shows why it is disabled when the person lacks access | Menu, then dialog | – | Opens with its own error and ลองอีกครั้ง | Deactivate and delete always ask |
| **Page numbers** | Click, or Enter or Space | Shows that page | Tree keeps parents with their children across pages | – | Same page | Range announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Clear search (ล้างการค้นหา)** | Click, or Enter or Space | Empties the search | Full tree returns | – | Same page | Result count announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Create from search (สร้างหมวด “มะพร้าว”)** | Click, or Enter | Opens a new category with the searched name | Drawer with the name filled in | Same as the category form | Drawer | – | Opens with its own error and ลองอีกครั้ง | – |

## Category form

Screens: [CategoryForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm), [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Category name** | Type | Sets the name; while the slug is still automatic it follows the name | Counter 9/60; slug preview updates | Required, 2–60 characters, unique among siblings (case and spaces ignored) | Same drawer | Error clears when fixed | Message under the field | – |
| **Slug** | Type | Sets the address by hand | Marked แก้เองแล้ว; no longer follows the name | a–z, 0–9 and hyphen; unique among all categories, active or not | Same drawer | – | Message under the field | – |
| **Generate from name (สร้างจากชื่อ)** | Click, or Enter or Space | Rebuilds the slug from the name. Thai is romanized, for example เค้กมะพร้าว to khek-maphrao | Slug field updates, marked automatic again | Same as slug | Same drawer | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Description** | Type | Text shown under the category heading in the shop | Counter appears from 200 characters | Up to 300 characters | Same drawer | – | Message under the field | – |
| **Change image (เปลี่ยนรูป), remove image (ลบรูป)** | Choose or drop a file | Uploads or removes the category image | Progress on the thumbnail; preview updates | JPEG, PNG, WebP, up to 5 MB, at least 600 × 600 | Same drawer | Thumbnail appears | File is marked with the reason and ลองอีกครั้ง | – |
| **Parent category (อยู่ในหมวด)** | Click, or arrow keys | Opens the category tree | Itself, its children and second-level categories are disabled with the reason | Two levels at most; no loops | Same drawer | – | Previous choice stays; message beside it | When moving a category with children: says they move with it |
| **Display order** | Type | Sets the position among siblings | Preview of the menu reorders | Whole number from 1 | Same drawer | – | Message under the field | – |
| **Active switch (เปิดใช้งาน)** | Click, or Enter or Space | Shows or hides the category in the shop | Word beside the switch changes | – | Same drawer | Saved with the form | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Turning off a category with products or children opens the impact dialog |
| **Save (บันทึก)** | Click, or Enter | Saves the category | Button shows progress; drawer closes | All fields; name and slug checked again on the server | Back to the list, the row highlighted for 2 seconds | Toast “บันทึก ‘เค้กผลไม้’ แล้ว” with ดูในหน้าร้าน | Everything typed stays; problems listed on top, focus on the first | When the slug of an active category changes: old address will redirect |
| **Cancel (ยกเลิก), ×** | Click, or Enter or Space | Closes the drawer | Focus returns to the row | – | Category list | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Asks when something changed |
| **Delete (ลบ)** | Click, or Enter | Opens the right dialog for this category | Unused: delete confirmation. With products: move dialog. With children: says to move them first | – | Dialog over the drawer | – | Opens with its own error and ลองอีกครั้ง | Always |
| **Delete category, in the dialog (ลบหมวดหมู่)** | Click, or Enter | Deletes it; the old address redirects to the parent | Dialog and drawer close | Not used by any product and has no children | Category list | Toast “ลบ ‘เค้กวันแม่’ แล้ว” | Everything typed stays; problems listed on top, focus on the first | The dialog itself; focus starts on ไม่ลบ |
| **Move products and delete (ย้าย 2 สินค้าแล้วลบ)** | Click, or Enter | Moves products whose main category this is, removes it from the others, then deletes | Progress in the button | A destination is chosen; it can't be the category itself | Category list | Toast with the number of products moved | Everything typed stays; problems listed on top, focus on the first | The dialog itself |
| **Deactivate instead (ปิดใช้งานแทน)** | Click, or Enter or Space | Opens the deactivation dialog | – | – | Dialog | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Deactivate, in the dialog (ปิดใช้งาน 3 หมวด)** | Click, or Enter | Deactivates the category and its children | Status ปิดใช้งาน on each row | – | Category list | Toast with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | The dialog itself, naming products left without an active category |
| **See products (ดู 3 สินค้า)** | Click, or Enter | Opens the products left without an active category | Product list, filtered, in a new tab | – | Products | – | Target page shows its own error with ลองอีกครั้ง | – |

## Tag list

Screens: [Tags](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Create tag (สร้างแท็ก)** | Click, or Enter | Opens the tag dialog | Focus in the name | – | Dialog, address /products/tags/new | – | Opens with its own error and ลองอีกครั้ง | – |
| **Search, status, color, sort** | Type | Filters and sorts | Chips and result count | – | Same page | Result count announced | Message under the field | – |
| **Tag or row** | Click, or Enter | Opens the tag | Dialog filled in | – | Dialog | – | Opens with its own error and ลองอีกครั้ง | – |
| **Row menu: edit, activate or deactivate, delete** | Click, or Enter | Lists actions | Menu | – | Menu, then dialog | – | Opens with its own error and ลองอีกครั้ง | Delete and deactivate ask when the tag is used |
| **Row check boxes** | Click, or Enter or Space | Selects tags | Bulk bar: เปิดใช้งาน, ปิดใช้งาน, ลบ | – | Same page | Count announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Bulk delete always asks and names how many products are affected |

## Tag form

Screens: [TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Tag name** | Type | Sets the name | Preview updates as you type | Required, up to 30 characters, unique (case and spaces ignored) | Same dialog | Error clears when fixed | Message under the field | – |
| **Open the existing tag (เปิดแท็กเดิม)** | Click, or Enter | Leaves the new tag and opens the existing one | Dialog switches content | – | Existing tag | – | Target page shows its own error with ลองอีกครั้ง | Asks if something else was typed |
| **Description** | Type | Note for staff | – | Up to 120 characters | Same dialog | – | Message under the field | – |
| **Color swatch** | Click, or arrow keys | Chooses one of eight colors | Selected swatch gets a ring and a check mark; its name is written below; preview updates | – | Same dialog | – | Previous choice stays; message beside it | – |
| **Custom color (กำหนดเอง)** | Click, or arrow keys | Opens the color field | Hex field and the closest readable tint | Valid hex. Text on it must reach 4.5:1; too dark a color is refused with a lighter suggestion | Same dialog | – | Previous choice stays; message beside it | – |
| **Use suggested color (ใช้สีนี้)** | Click, or Enter or Space | Replaces the custom color with the readable tint | Field and preview update | – | Same dialog | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Active switch** | Click, or Enter or Space | Allows or stops new use | – | – | Same dialog | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | Deactivating a used tag says it stays on its products |
| **Create tag, save (สร้างแท็ก, บันทึก)** | Click, or Enter | Saves the tag | Dialog closes | All fields | Tag list, or back to the product form with the tag chosen | Toast “สร้างแท็ก ‘คริสต์มาส’ แล้ว” | Everything typed stays; problems listed on top, focus on the first | – |
| **Delete from products (ลบจาก 9 สินค้า)** | Click, or Enter | Removes the tag from every product, then deletes it | Progress in the button | – | Tag list | Toast with the number of products | Everything typed stays; problems listed on top, focus on the first | The dialog itself; it lists the products and offers ปิดใช้งานแทน |

## Attribute list

Screens: [Attributes](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Attributes)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Create attribute (สร้างคุณลักษณะ)** | Click, or Enter | Opens an empty attribute | Detail page with the name focused and no options yet | – | /products/attributes/new | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Search, display type, status, sort** | Type | Filters and sorts | Chips and result count | – | Same page | Result count announced | Message under the field | – |
| **Row** | Click, or Enter | Opens the attribute | Detail page | – | /products/attributes/size | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Row menu: edit, duplicate, activate or deactivate, delete** | Click, or Enter | Lists actions | Menu | Delete is disabled with the reason while products use it | Menu, then dialog | – | Opens with its own error and ลองอีกครั้ง | Deactivate and delete always ask |
| **Custom cakes link (เค้กสั่งทำ)** | Click, or Enter | Opens custom cake options | Custom cake option groups | – | /custom-cakes/options | – | Target page shows its own error with ลองอีกครั้ง | – |

## Attribute detail

Screens: [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail), [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Attribute name** | Type | Name used by staff | – | Required, unique, up to 40 characters | Same page | – | Message under the field | – |
| **Code (รหัส)** | Type | Short code used in SKUs and exports | Locked with a padlock once any product uses it | A–Z, 0–9 and underscore, unique, up to 20 characters | Same page | – | Message under the field | – |
| **Display name (ชื่อที่ลูกค้าเห็น)** | Type | Question shown in the shop | Preview heading updates | Required, up to 40 characters | Same page | – | Message under the field | – |
| **Description** | Type | Help under the question in the shop | – | Up to 200 characters | Same page | – | Message under the field | – |
| **Display type card** | Click, or arrow keys | Dropdown, radio, color swatch, image swatch or button | Preview redraws; options table shows the column the type needs (color or image) | Color and image need a value on every active option before saving | Same page | – | Previous choice stays; message beside it | When products use the attribute: says how many shop pages change |
| **Preview switch (ปุ่ม, เลื่อน, วงกลม)** | Click, or arrow keys | Tries another display type without changing the setting | Preview redraws | – | Same page | – | Previous choice stays; message beside it | – |
| **Active switch, deactivate (ปิดใช้งาน)** | Click, or Enter | Opens the deactivation dialog | – | – | Dialog | – | Opens with its own error and ลองอีกครั้ง | Always: choose to only stop new use, or also turn off existing variants |
| **Save (บันทึก)** | Click, or Enter | Saves the attribute and its options | Button shows progress | All fields and every option | Attribute list | Toast “บันทึก ‘ขนาด’ แล้ว” | Everything typed stays; problems listed on top, focus on the first | When the change reaches products: says how many |
| **Products using it (ดูทั้ง 18)** | Click, or Enter | Opens products filtered by this attribute | Product list with a chip | – | /products?attribute=size | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Change display type, in the dialog (เปลี่ยนให้ 18 สินค้า)** | Click, or Enter | Applies the new display type | Dialog closes; preview shows the new type | – | Attribute detail | Toast with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | The dialog itself |

## Variant options

Screens: [AttributeDetail](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail), [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Add option (เพิ่มตัวเลือก)** | Click, or Enter | Opens an empty option | Dialog with the fields the display type needs | – | Dialog | – | Opens with its own error and ลองอีกครั้ง | – |
| **Option name** | Type | Name in the back office | – | Required, unique within the attribute, up to 40 characters | Same dialog | – | Message under the field | – |
| **Option value (ค่า)** | Type | Code used in SKUs | Locked once used by a variant | A–Z, 0–9, up to 10 characters, unique within the attribute | Same dialog | – | Message under the field | – |
| **Display label (ป้ายที่ลูกค้าเห็น)** | Type | Text shown in the shop | Previous label shown under the field while editing | Up to 40 characters | Same dialog | – | Message under the field | – |
| **Image** | Choose or drop a file | Picture for image swatches | Thumbnail | Required when the display type is รูปภาพ; JPEG, PNG, WebP up to 2 MB | Same dialog | – | File is marked with the reason and ลองอีกครั้ง | – |
| **Color value** | Type | Hex value, or a picked color | Swatch updates | Required when the display type is สี; valid hex | Same dialog | – | Message under the field | – |
| **Save option, add option (บันทึกให้ 17 สินค้า, เพิ่มตัวเลือก)** | Click, or Enter | Saves the option | Dialog closes; the row appears or updates | All fields | Attribute detail | Toast | Everything typed stays; problems listed on top, focus on the first | When used: the button names the number of products and the warning says price, SKU and orders don't change |
| **Drag handle, up and down arrows** | Drag, or button or menu | Changes the order of options | First can't go up, last can't go down | – | Same page | New position announced | Returns to its place; toast says why | – |
| **Option status switch** | Click, or Enter or Space | Turns an unused option on or off at once | Word beside the switch changes | – | Same page | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | A used option opens the deactivation dialog instead |
| **Deactivate option, in the dialog (ปิดใช้งาน)** | Click, or Enter | Stops new use, and turns off existing variants only if chosen | Status ปิด in the row | One choice selected | Attribute detail | Toast with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | The dialog itself |
| **Delete option, in the menu** | Click, or Enter | Deletes an unused option, or explains why it can't | Confirmation, or the in-use dialog with the variants that use it | Not used by any variant | Dialog | Toast “ลบ ‘4 ปอนด์’ แล้ว” | Opens with its own error and ลองอีกครั้ง | Always |

## Product variants

Screens: [Variants](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Variants), [VariantEdit](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantEdit), [VariantDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-VariantDialogs), [ProductPickers](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductPickers), [ProductForm](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductForm), [ProductDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-ProductDialogs)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Category field, in the product form** | Click, or Enter | Opens the category tree | Search on top; first chosen category is marked หมวดหลัก; inactive ones disabled | At least one category to sell the product | Popover | – | Opens with its own error and ลองอีกครั้ง | – |
| **Category in the tree** | Click, or arrow keys | Adds or removes the category | Chip appears or goes; a star marks the main one | – | Same form | – | Previous choice stays; message beside it | – |
| **Create category (สร้างหมวดใหม่)** | Click, or Enter | Opens a small category form inside the product form | Name and parent only; slug automatic | Same as the category form | Dialog over the product form | Chosen at once, toast “สร้างหมวดแล้ว” | Opens with its own error and ลองอีกครั้ง | – |
| **Tag field** | Type | Searches tags while typing; Enter chooses | Chosen tags become chips with × | Inactive tags are hidden | Same form | – | Message under the field | – |
| **Create tag “…” (สร้างแท็ก)** | Click, or Enter | Opens the inline tag dialog with the typed name | Name, color and preview | Same as the tag form | Dialog over the product form | Tag created and chosen; the form keeps everything typed | Opens with its own error and ลองอีกครั้ง | – |
| **Tag chip ×** | Click, or Enter or Space | Removes the tag from this product | Chip disappears | – | Same form | Saved with the form | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Manage master data links (จัดการหมวดและแท็ก, จัดการคุณลักษณะ)** | Click, or Enter | Opens master data in a new tab | The product form stays open with its changes | – | Categories or Attributes, new tab | – | Target page shows its own error with ลองอีกครั้ง | – |
| **Add attribute (เพิ่มคุณลักษณะ)** | Click, or Enter | Lists attributes from master data | Already used ones are ticked; inactive ones disabled | At most 3 attributes per product | Popover or dialog | – | Opens with its own error and ลองอีกครั้ง | – |
| **Option chip, in the attributes card** | Click, or arrow keys | Uses or stops using an option for this product | Check mark on; summary recounts combinations | At least one option per attribute | Same page | Count announced | Previous choice stays; message beside it | Unchecking an option that existing variants use opens “เอาออก” dialog |
| **Remove attribute (×)** | Click, or Enter | Removes the attribute from this product | Dialog lists what happens to each variant | – | Dialog | – | Opens with its own error and ลองอีกครั้ง | Always |
| **Generate variants (สร้างตัวเลือก)** | Click, or Enter | Shows new, kept and excluded combinations | Dialog with the starting price for new ones | Over 100 combinations is refused with advice to use fewer options | Dialog | – | Opens with its own error and ลองอีกครั้ง | The dialog itself |
| **Create, in the dialog (สร้าง 2 ตัวเลือก)** | Click, or Enter | Adds only the new variants | New rows appear, highlighted; off sale unless the switch was on | – | Product variants | Toast “สร้าง 2 ตัวเลือกแล้ว” with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | – |
| **Not sold: add (เพิ่ม), remove (×)** | Click, or Enter or Space | Adds or removes an excluded combination with a reason | Row appears or goes; summary recounts | Reason up to 80 characters; an existing variant can't be excluded until it is deleted | Same page | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Add one (เพิ่มทีละแบบ)** | Click, or Enter | Pick one value per attribute | SKU proposed from the codes | Not a duplicate; not excluded (offers to remove the exclusion) | Dialog | Row appears | Opens with its own error and ลองอีกครั้ง | – |
| **Row check box, select all** | Click, or Enter or Space | Selects variants | Bulk bar: แก้ราคา, เปิดขาย, ปิดขาย, ลบ | – | Same page | Count announced | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Bulk price (แก้ราคา)** | Click, or Enter | Set a price, or add baht or percent | Before and after for each row | Result above 0; compare-at price must stay higher or is cleared | Dialog | Toast “แก้ราคา 2 ตัวเลือกแล้ว” with เลิกทำ | Opens with its own error and ลองอีกครั้ง | – |
| **Bulk on sale, off sale (เปิดขาย, ปิดขาย)** | Click, or Enter or Space | Changes status of the selected variants | Badges change | The default variant can't be turned off | Same page | Toast with เลิกทำ | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Bulk delete (ลบ)** | Click, or Enter | Deletes variants without open orders | Dialog says which can't be deleted and turns them off instead | – | Dialog | Toast | Opens with its own error and ลองอีกครั้ง | Always |
| **Drag handle** | Drag, or button or menu | Changes the order customers see | Rows move | – | Same page | Order announced | Returns to its place; toast says why | – |
| **Variant row** | Click, or Enter | Opens the variant | Drawer with its fields | – | Drawer, address /products/ck-str/variants/2c | – | Opens with its own error and ลองอีกครั้ง | – |
| **Variant name** | Type | Name customers see | – | Required, up to 80 characters | Same drawer | – | Message under the field | – |
| **SKU** | Type | Sets the SKU | – | Required, unique in the shop; a deleted variant's SKU can't be reused | Same drawer | – | Message under the field | – |
| **Price, compare-at price** | Type | Sets the selling price and the struck-through price | – | Price above 0; compare-at price higher than price | Same drawer | – | Message under the field | – |
| **Variant image** | Click, or arrow keys | Chooses one of the product's images, or uploads one | Ring and check mark on the chosen image; without one, the product cover is used and marked | JPEG, PNG, WebP up to 5 MB | Same drawer | – | Previous choice stays; message beside it | – |
| **Availability (ตามสินค้า, กำหนดเอง)** | Click, or arrow keys | Follows the product, or sets its own days in advance and daily limit | Fields appear for กำหนดเอง | Whole numbers from 0 | Same drawer | – | Previous choice stays; message beside it | – |
| **On sale switch** | Click, or Enter or Space | Sells or stops selling this variant | – | Default can't be turned off | Same drawer | Saved with the drawer | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Make default (ตั้งเป็นค่าเริ่มต้น)** | Click, or Enter or Space | Makes it the first choice in the shop | Names the current default | Must be on sale | Same drawer | Saved with the drawer | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |
| **Save variant (บันทึก)** | Click, or Enter | Saves the variant | Drawer closes, row updates | All fields | Product variants | Toast “บันทึกแล้ว” | Everything typed stays; problems listed on top, focus on the first | – |
| **Delete variant (ลบ, ลบตัวเลือก)** | Click, or Enter | Deletes the variant | Row disappears | Not in an open order (then it is turned off instead) | Product variants | Toast | Everything typed stays; problems listed on top, focus on the first | Always; says old orders keep name, price and SKU |
| **Remove option from product (เอาออก)** | Click, or Enter | Deletes variants without open orders, turns off the others | Rows go or turn off | – | Product variants | Toast with the counts | Everything typed stays; problems listed on top, focus on the first | The dialog itself |
| **Back to product (กลับไปที่สินค้า), save (บันทึก)** | Click, or Enter | Saves and returns | – | All rows valid | Product form | Toast | Everything typed stays; problems listed on top, focus on the first | Asks when leaving without saving |
| **Search and choose (ค้นหาและเลือก)** | Click, or Enter | Opens the category and tag pickers | Popover under the field | – | Same form | – | Opens with its own error and ลองอีกครั้ง | – |
| **Create and choose (สร้างและเลือก)** | Click, or Enter | Creates the tag and adds it to the product | Dialog closes; chip appears; form keeps everything typed | Name unique, color readable | Product form | Toast “สร้างแท็กแล้ว” | Everything typed stays; problems listed on top, focus on the first | – |
| **Apply bulk price (ใช้กับ 2 ตัวเลือก)** | Click, or Enter | Applies the new prices | Rows update | Result above 0 | Product variants | Toast with เลิกทำ | Everything typed stays; problems listed on top, focus on the first | – |
| **Remove exclusion (เอาออกจากชุดที่ไม่ขาย)** | Click, or Enter or Space | Removes the combination from the not-sold list, so it can be added | Warning disappears; add button works | – | Same dialog | – | Change is reversed; toast “ทำไม่สำเร็จ ลองอีกครั้ง” | – |

## Add-ons

Screens: [AddOns](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AddOns)

| Control | Trigger | Action | UI response | Validation | Navigation | Success | Error | Confirmation |
|---|---|---|---|---|---|---|---|---|
| **Add add-on (เพิ่มของเสริม)** | Click, or Enter | Opens an empty add-on in the side panel | Panel title becomes เพิ่มของเสริม; name focused | – | Same page | – | Opens with its own error and ลองอีกครั้ง | – |
| **Search, applies to, status** | Type | Filters the list | Chips and result count | – | Same page | Result count announced | Message under the field | – |
| **Add-on name or row** | Click, or arrow keys | Edits it in the side panel | Row highlighted; panel filled in | – | Same page; phone opens a full-screen sheet | – | Previous choice stays; message beside it | Asks when the panel has unsaved changes |
| **Price, highest number** | Type | Sets price and the highest number per item | – | Price 0 or more; highest 1 to 20 | Same page | – | Message under the field | – |
| **Applies to** | Click, or arrow keys | Categories, with sub-categories, or products | Chips | At least one | Same page | – | Previous choice stays; message beside it | – |
| **Exclude products** | Click, or arrow keys | Products in those categories that don’t offer it | Chips | – | Same page | – | Previous choice stays; message beside it | – |
| **Stock item** | Click, or arrow keys | Links an inventory item, deducted per add-on sold | Quantity left shown in the list | – | Same page | – | Previous choice stays; message beside it | – |
| **Save add-on (บันทึก)** | Click, or Enter | Saves it | List row updates | All fields | Same page | Toast | Everything typed stays; problems listed on top, focus on the first | When the price changed: says open orders keep the old price |
| **Row menu: duplicate, deactivate, delete** | Click, or Enter | Lists actions | Menu | Delete refused while in open orders | Menu, then dialog | Toast | Opens with its own error and ลองอีกครั้ง | Deactivate and delete always ask |
