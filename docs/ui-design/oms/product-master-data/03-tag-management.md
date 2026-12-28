# Tag management

Labels that cut across categories, such as วันเกิด, ขายดี or หวานน้อย. A product can have many tags.

## Tag list

[Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags-m) · Address /products/tags · Controls: [Tag list](./08-master-data-interactions.md#tag-list)

| Region | Content |
|---|---|
| Header | “10 แท็ก · เปิดใช้งาน 8 · สินค้าหนึ่งชิ้นติดได้หลายแท็ก”, สร้างแท็ก |
| Toolbar | Search, status, color, sort by most used |
| Table | Selectable rows; bulk bar for activate, deactivate and delete |
| Note | Colors are for staff; the shop shows tags as text filters |


| Column | Content |
|---|---|
| Tag name | TagBadge in its color |
| Color | Dot and color name, hidden on tablet |
| Description | Note for staff, or – |
| Number of products | 14 |
| Status | เปิดใช้งาน or ปิดใช้งาน |
| Created date | 12 มิ.ย. 2569, hidden on tablet |

**Sorting and pagination:** most used (default), name, newest; 20 rows per page.

## Create or edit tag

[TagDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-TagDialogs) · Dialog, 460px · Controls: [Tag form](./08-master-data-interactions.md#tag-form)

| Field | Required | Rules | Example |
|---|---|---|---|
| Tag name | Yes | Up to 30 characters; unique ignoring case and spaces | คริสต์มาส |
| Description | No | Up to 120 characters | ขายช่วง 15–26 ธ.ค. |
| Tag color | Yes | One of eight presets, or a custom color that keeps text readable | มินต์ |
| Status | Yes | Inactive tags can’t be added to products | เปิดใช้งาน |


### Colors

| Preset | Hex | Text contrast |
|---|---|---|
| ชมพู | #F9DDE4 | above 11:1 |
| เหลือง | #FBEFC2 | above 11:1 |
| พีช | #FBE0CF | above 11:1 |
| เซจ | #DDEDD5 | above 11:1 |
| ฟ้า | #DCE7F5 | above 11:1 |
| ม่วง | #E7DFF3 | above 11:1 |
| มินต์ | #D5EEE7 | above 11:1 |
| เทา | #ECEBE7 | above 11:1 |

- **Predefined colors:** the eight presets above, chosen with one click.
- The selected swatch has a ring and a check mark, and its name is written below, so color is never the only cue.
- **Custom color:** a hex field. If text on it would fall below 4.5:1, it is refused and the closest readable tint is offered with ใช้สีนี้.
- **Live preview:** the badge as it appears in lists and, with ×, in the product form.

## Duplicates, deactivation and deletion

- **Duplicate name:** error under the field, and เปิดแท็กเดิม to open the existing tag.
- **Deactivate:** the tag stays on its products but can no longer be added. The shop filter disappears.
- **Delete unused:** simple confirmation.
- **Delete in use:** the dialog lists the products, explains that the tag is removed from all of them and the shop filter goes, and offers ปิดใช้งานแทน. The delete button names the number: ลบจาก 9 สินค้า.

## States

| State | What the person sees |
|---|---|
| Empty | “ยังไม่มีแท็ก” with สร้างแท็ก |
| No results | Offers to create a tag with that name |
| Validation | Duplicate name; color too dark |
| Read only | Disabled buttons with the reason |


## Tablet and phone

- **Tablet:** color and created date leave the table.
- **Phone:** [Tags-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Tags-m). One card per tag: badge, number of products, status. The dialog is full screen.
