# Category management

How products are grouped in the shop’s menu, filters and reports. Two levels: main categories and their sub-categories.

## Category list

[Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories) · [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories-t) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories-m) · Address /products/categories · Controls: [Category list](./08-master-data-interactions.md#category-list)

| Region | Content |
|---|---|
| Header | Title, “10 หมวด · เปิดใช้งาน 9”, a note that this order is the shop menu order, สร้างหมวดหมู่ |
| Toolbar | Search by name or slug, status, parent, sort; view switch ลำดับชั้น or รายการ |
| Table | Tree in display order. Sub-categories are indented with a connector under their parent |
| Note | How product counts are calculated |
| Footer | Range and pages |


| Column | Content | Rule |
|---|---|---|
| Sort order (ลำดับ) | Drag handle and number | Number is the position among siblings. Handles show only in display-order sort |
| Category image | 40px thumbnail | Dashed placeholder when there is none |
| Category name | Name, indented for sub-categories | Opens the drawer |
| Slug | /c/fruit-cakes | Hidden on tablet |
| Parent category (อยู่ใน) | Parent, or “หมวดหลัก” | – |
| Number of products | 8 | Main categories count distinct products including sub-categories |
| Status | เปิดใช้งาน or ปิดใช้งาน | MasterDataStatusBadge |
| Last updated | 20 ธ.ค. | Hidden on tablet |
| Menu | Edit, activate or deactivate, delete | – |

**Sorting and pagination:** sort by display order (default, keeps the tree), name, number of products or last updated; 20 rows per page, a parent and its children are never split across pages.

Sample data: เค้ก (22) with เค้กผลไม้, เค้กช็อกโกแลต, เค้กวันเกิด, เค้กสั่งทำ and the inactive เค้กวันแม่; เบเกอรี (14) with ขนมปัง and คุกกี้; ของขวัญ (6).

## Create or edit category

[Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm-m) · Drawer over the list, 560px · Controls: [Category form](./08-master-data-interactions.md#category-form)

| Field | Required | Rules | Example |
|---|---|---|---|
| Category name | Yes | 2–60 characters; unique among siblings, ignoring case and spaces | เค้กผลไม้ |
| Slug | Yes | a–z, 0–9, hyphen; unique among all categories. Follows the name until edited by hand | fruit-cakes |
| Description | No | Up to 300 characters; shown under the heading in the shop | เค้กสดกับผลไม้ตามฤดู |
| Category image | No | JPEG, PNG, WebP up to 5 MB, square, at least 600px. Without it, the best-selling product’s image is used | – |
| Parent category | No | Empty means main category. Two levels at most; no loops | เค้ก |
| Display order | Yes | Whole number from 1, among siblings | 1 |
| Status | Yes | Active shows it in the shop menu and filters | เปิดใช้งาน |


### Slug from the name

- A new category’s slug follows the name as it is typed. Thai is romanized (เค้กมะพร้าว becomes khek-maphrao).
- Typing in the slug marks it แก้เองแล้ว; from then on it no longer follows the name. สร้างจากชื่อ makes it follow again.
- Changing the slug of an active category keeps the old address working as a redirect, and the drawer says so before saving.

### Parent and hierarchy

The parent field opens CategoryTreeSelect ([MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs)). Disabled, each with a reason:

- the category itself (“หมวดนี้เอง”);
- its own sub-categories, which would make a loop;
- sub-categories of other parents, which would make a third level (“ชั้นที่ 3 ไม่ได้”);
- a category that has sub-categories can’t become a sub-category itself.

### Preview

The side of the drawer shows the shop path (หน้าแรก › เค้ก › เค้กผลไม้) and the tile customers see, updated as fields change. An info note under it gives the number of products using the category.

## Activate, deactivate, delete

| Action | Unused category | Category with products or children |
|---|---|---|
| Deactivate | Immediate, with undo | Dialog: children are deactivated too; names products that will have no active category and can then only be found by search |
| Activate | Immediate | Children stay as they were; the dialog offers to activate them too |
| Delete | Confirmation; old address redirects to the parent | Children must be moved or deleted first. Products: choose where those with this as their main category move; it is removed from the others |

Dialogs: [MasterDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-MasterDialogs). Orders keep the category they were placed with.

## States

| State | What the person sees |
|---|---|
| Empty | “ยังไม่มีหมวดหมู่” with สร้างหมวดหมู่ |
| Search | Matching sub-categories with their parent greyed above |
| No results | Offers to create a category with the searched name |
| Validation | Duplicate name in the same parent; slug with invalid characters; slug taken |
| Read only | Staff see everything; create, drag and menus are disabled with the reason |


## Tablet and phone

- **Tablet:** [Categories-t](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories-t). Slug and last updated leave the table; the tree and drag handles stay.
- **Phone:** [Categories-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Categories-m). Cards indented under their parent, with name, parent, number of products and status. Reordering uses ย้ายขึ้น and ย้ายลง in the card menu. The form is full screen ([CategoryForm-m](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CategoryForm-m)).
