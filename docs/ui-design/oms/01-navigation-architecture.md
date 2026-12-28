# Navigation architecture

Seven groups. Daily work comes first; the product groups sit together in the middle, because master data is set up once and changed rarely. Settings and profile stay at the bottom.

```mermaid
flowchart TD
  H[OMS] --> A[ภาพรวม]
  H --> B[การขาย]
  H --> C[สินค้า]
  H --> D[ปฏิบัติการ]
  H --> E[ธุรกิจ]
  H --> S[ตั้งค่า]
  A --> A1[แดชบอร์ด]
  B --> B1[ออเดอร์]
  B --> B2[การชำระเงิน]
  B --> B3[ลูกค้า]
  B --> B4[ส่วนลด]
  C --> C1[สินค้า]
  C --> C2[เซ็ตสินค้า]
  H --> M[ข้อมูลหลักสินค้า]
  M --> M1[หมวดหมู่]
  M --> M2[แท็ก]
  M --> M3[คุณลักษณะ]
  H --> K[การปรับแต่งสินค้า]
  K --> K1[เค้กสั่งทำ]
  K --> K2[ของเสริม]
  D --> D1[การผลิต]
  D --> D2[จัดส่งและรับ]
  D --> D3[คลังวัตถุดิบ]
  E --> E1[รายงาน]
  E --> E2[พนักงาน]
```

## Where things are

| Module | Menu | Inside it |
|---|---|---|
| Dashboard | แดชบอร์ด | Dashboard |
| Orders | ออเดอร์ | Orders list, Order details, Create order, Configure a custom cake, Configure a product set |
| Products | สินค้า | Product list, Create or edit product, Product variants |
| Product sets and gift sets | เซ็ตสินค้า | Set list, Create or edit set, Set preview |
| Custom cake configuration | เค้กสั่งทำ | Option groups, Cake templates, Preview and price |
| Inventory | คลังวัตถุดิบ | Stock overview, Item details, Movement history |
| Production | การผลิต | Production overview, Production board, Production calendar, Job list, Job details |
| Delivery and pickup | จัดส่งและรับ | Today, Delivery calendar, Delivery list, Delivery details, Pickup details |
| Customers | ลูกค้า | Customer list, Customer details |
| Discounts and promotions | ส่วนลด | Discount list, Create or edit discount, Discount details |
| Payments | การชำระเงิน | Payment overview, Payment history, Payment details |
| Staff and permissions | พนักงาน | Staff list, Staff details, Roles and permissions |
| Reports and analytics | รายงาน | Sales report, Order report, Product performance, Customer report, Inventory report, Production report, Payment report |
| Notifications | Bell, then ดูทั้งหมด | Notification center, Notification preferences |
| Settings | ตั้งค่า | Store profile, Business information, Store appearance, Order settings, Product settings, Custom cake settings, Inventory settings, Production settings, Delivery settings, Payment settings, Tax and invoice settings, General preferences |
| Product master data | หมวดหมู่, แท็ก, คุณลักษณะ | Category list and form, tag list and form, attribute list and detail with options. See [product-master-data](./product-master-data/01-product-master-data-overview.md) |
| Product configuration | เค้กสั่งทำ, ของเสริม | Custom cake option groups and templates, add-ons |

Notifications have no menu item: the bell is on every page. Counts appear only beside work that waits for someone: orders to confirm, late jobs, and stock to buy.

## Levels

1. **Module:** one menu item, one address, for example /orders.
2. **View:** tabs on the same module. The address changes, the header stays.
3. **Record:** a page when the work is long (order, product, customer), a panel beside the list when it is short (job, stock item).
4. **Dialog:** one short task. It has no address, except panels that can be shared.

## Moving between records

```mermaid
flowchart LR
  O[Order] --- C[Customer]
  O --- P[Payment]
  O --- J[Job]
  O --- D[Delivery or pickup]
  J --- I[Stock item]
  O --- R[Product]
  R --- S[Set]
  R --- T[Cake template]
  R --- K[Category and tags]
  R --- V[Variant attributes]
  R --- A[Add-ons]
  X[Discount] --- O
```

Each link works both ways. Nobody needs the menu to follow one order.

## Back, refresh and sharing

- Filters, tab, sort and page are part of the address. Back returns to the same list at the same place.
- Back closes a panel before it leaves the page.
- A link to a record someone can't see explains which role can open it, without showing the content.
- Leaving a changed form always asks first.

## Access

Menu items a role can't open are left out. The start page follows the role: dashboard for most, production board for the kitchen, today's delivery for drivers if they choose it in preferences. Levels are in [14](./14-staff-permissions.md#starting-access-levels).
