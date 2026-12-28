# Variant option management

Each attribute has its own option section on [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-m). Controls: [Variant options](./08-master-data-interactions.md#variant-options). Dialogs: [OptionDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-OptionDialogs).

## Option list

| Column | Example | Rule |
|---|---|---|
| Order | Drag handle | Also up and down arrows |
| Option name and display label | 2 ปอนด์ · 2 ปอนด์ · 8–10 ที่ | – |
| Option value | 2LB | Locked once used |
| Image or color | Thumbnail or swatch | Only for image and color types |
| Used in | 36 ตัวเลือก · 17 สินค้า | “ยังไม่ใช้” when unused |
| Status | Switch with เปิด or ปิด | Used options ask first |
| Actions | Edit, menu | Menu: duplicate, deactivate, delete |

The order here is the default order whenever a product starts using the attribute. A product that has ordered its own variants keeps its order.

## Option fields

| Field | Required | Rules | Example |
|---|---|---|---|
| Option name | Yes | Up to 40 characters, unique in the attribute | 2 ปอนด์ |
| Option value | Yes | A–Z, 0–9, up to 10, unique in the attribute; used in SKUs; locked once used | 2LB |
| Display label | No | What customers see; defaults to the name | 2 ปอนด์ · 8–10 ที่ |
| Image | For image swatch | JPEG, PNG, WebP up to 2 MB | – |
| Color value | For color swatch | Hex; the name is shown beside the swatch | #CFE3F5 |
| Sort order | Yes | Set by dragging or arrows | 3 |
| Status | Yes | Inactive options can’t be chosen for products | เปิดใช้งาน |


## Interactions

| Action | Unused option | Option used by variants |
|---|---|---|
| Add | Dialog; not added to any product | – |
| Edit | Free | Warning with counts. Value locked. Name, label, image and color change on all products after saving; SKU, price and orders don’t |
| Reorder | Drag or arrows | Same; products with their own order keep it |
| Deactivate | Switch, with undo | Dialog: stop new use only, or also turn off the listed variants |
| Activate | Switch | Switch; variants turned off earlier stay off |
| Delete | Confirmation | Refused; lists the variants and offers ปิดใช้งานแทน |
| Preview | Customer preview redraws with active options | Inactive options are left out |

## Editing on a phone

[AttributeDetail-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-AttributeDetail-m). Each option is a card with its name, label and usage, up and down arrows (44px) and an edit button. There is no dragging on touch. Editing opens the option dialog full screen, with save above the keyboard.
