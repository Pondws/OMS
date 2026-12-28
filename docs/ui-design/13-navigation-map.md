# Navigation map

> **For the OMS, use [the oms folder](./oms/00-overview.md).** It replaces the OMS map here. Statuses, roles and pages changed there.

**Status:** proposed, design only. Which pages exist, how they connect, and how people get back.

Routes match [09-page-inventory.md](./09-page-inventory.md). Controls are defined in [12-interaction-specifications.md](./12-interaction-specifications.md).

## Storefront map

```mermaid
flowchart TD
  Home[Home] --> List[Product listing]
  Home --> Build[Custom cake builder]
  List --> PDP[Product detail]
  List --> Set[Set detail]
  PDP --> Cart[Cart]
  Set --> Cart
  Build --> Cart
  Cart --> Co[Checkout]
  Co --> Ok[Order confirmation]
  Ok --> Track[Track an order]
  Any[Any page] --> Cart
  Any --> Si[Sign in and register]
  Any --> Track
  Si --> Prof[Profile]
  Prof --- Hist[Order history]
  Prof --- Addr[Saved addresses]
  Hist --> Det[Order details]
  Det --> Ok
```

## OMS map

```mermaid
flowchart LR
  Si[Sign in] --> D[Dashboard]
  D --- S[Sales]
  D --- C[Catalog]
  D --- O[Operations]
  D --- B[Business]
  D --- T[Settings]
  S --> OL[Order list] --> OD[Order details]
  S --> CO[Create order] --> OD
  S --> CL[Customer list] --> CP[Customer profile]
  S --> DL[Discount list] --> DF[Create or edit discount]
  C --> PL[Product list] --> PD[Product detail] --> PF[Create or edit product]
  C --> SL[Set list] --> SF[Create or edit set]
  C --> OG[Option groups]
  C --> CT[Categories, tags]
  O --> I[Inventory overview] --- IG[Ingredient list]
  I --> M[Stock movements]
  O --> PB[Production board] --- PC[Production calendar]
  PB --- MT[My tasks]
  PB --> JD[Production details]
  O --> DS[Delivery and pickup schedule] --> DD[Delivery details]
  B --> ST[Staff list] --> SP[Staff profile]
  ST --- RP[Roles and permissions]
  B --> RE[Reports]
  T --> SE[Store profile, general, display]
```

A plain line joins tabs of one area. An arrow goes deeper.

## Ways in from outside

| From | Lands on | If it can't open |
|---|---|---|
| Search engine, social post | Home, listing, product, set | Product is gone: says so, with similar products |
| Message to a customer: order made, date changed, out for delivery | Track an order, already open for that order | Link expired: the form, with the number filled in |
| Message: please pay, slip refused | Order confirmation, at payment | Already paid: the same page shows "ชำระแล้ว" |
| Password or invite link | Sign in, set password state | "ลิงก์หมดอายุแล้ว", with a new link |
| Bookmark in the OMS | That page, after signing in | No permission: says who to ask, with a link to the start page |

Sending these messages is outside this design. The map only says where their links lead.

## Global navigation

| Place | Storefront | OMS |
|---|---|---|
| Always in view | Header: categories, search, account, cart | Sidebar and top bar |
| Phone | OV-41 drawer; cart stays in the header | OV-01 drawer; create order stays in the top bar |
| Where am I | Current category marked; category link on products | Current sidebar item, breadcrumb, page title |
| Inside an area | Account tabs | Tabs under the title |
| Short version | Checkout: logo, help and back to cart only | Sign in: no sidebar |

## Back and memory

| Situation | What happens |
|---|---|
| Back to a list | Same filters, sort, page and scroll position |
| Browser back with an overlay open | Closes the overlay, stays on the page |
| Browser back in the builder | Goes to the step before |
| Browser back after placing an order | Goes to the cart, now empty, with a link to the order. Never sends it again |
| Breadcrumb | Goes up a level, never back in time |
| Opening a record from another area | Breadcrumb shows the record's own area; browser back returns to where the person was |
| Refresh | Keeps filters, tab and builder step. Unsaved form text is lost, after the browser asks |

### What the address remembers

| Page | Kept in the address |
|---|---|
| Lists | View, search text, filters, sort, page |
| Product listing | Category, occasion, price, date, sort |
| Custom cake builder | Step. Answers stay on the device |
| Production and delivery | Date, type, staff filter |
| Reports | Report, dates, compare |
| Never | Names, phone numbers, addresses, payment details |

A search by name or phone in the OMS is kept for the visit, but not in the address.

## Where people land after an action

| Action | Lands on |
|---|---|
| Sign in | The page first asked for, or the start page |
| Create or edit product | Product detail |
| Create or edit set, discount, option group | Its list |
| Create order | Order details |
| Change a status | Same page |
| Delete from a details page | Its list |
| Delete from a list | Same list, focus on the next row |
| Add to cart | Same page, with OV-45 |
| Update a cart item | Cart |
| Place an order | Order confirmation |
| Cancel an order | Same page |
| Sign out | OMS: sign in. Storefront: Home |

## Access by role

A working assumption for design. Owners can change it in Roles and permissions.

| Area | Owner | Manager | Sales | Kitchen | Driver |
|---|---|---|---|---|---|
| Dashboard | All | All | Orders part | Production part | Own deliveries |
| Orders | Manage | Manage | Edit | – | – |
| Customers | Manage | Manage | Edit | – | – |
| Discounts | Manage | Manage | View | – | – |
| Products, sets, options | Manage | Manage | View | View | – |
| Inventory | Manage | Manage | View | Edit | – |
| Production | Manage | Manage | View | Edit | – |
| Delivery and pickup | Manage | Manage | Edit | View | Own deliveries |
| Staff and roles | Manage | View staff | – | – | – |
| Reports | All | All | – | – | – |
| Settings | Manage | Manage | Display only | Display only | Display only |
| Start page | Dashboard | Dashboard | Order list | Production board | Delivery schedule |

"–" means the area is left out of the menu. Opening its address shows "ไม่มีสิทธิ์เข้าถึง", with who to ask.

## Page by page

"Menu" means the sidebar, or the storefront header and footer. "Arrives from" and "Leads to" come from the control tables, so they match them.

### Storefront pages

| Page | Route | Arrives from | Leads to |
|---|---|---|---|
| [Home](./05-ecommerce-ui-specification.md#home) | `/` | Menu, Custom cake builder, Order confirmation, Profile, Order history, Order details, Saved addresses | Product listing, Custom cake builder, Product detail, Set detail |
| [Product listing](./05-ecommerce-ui-specification.md#product-listing) | `/products, /search` | Menu, Home, Product detail, Cart, Order history | Product detail, Set detail, Custom cake builder |
| [Product detail](./05-ecommerce-ui-specification.md#product-detail) | `/products/[slug]` | Home, Product listing, Cart | Cart, Set detail, Product listing |
| [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder) | `/custom-cake` | Menu, Home, Product listing, Cart | Home, Cart |
| [Set detail](./05-ecommerce-ui-specification.md#set-detail) | `/sets/[slug]` | Home, Product listing, Product detail, Cart | Cart |
| [Cart](./05-ecommerce-ui-specification.md#cart) | `/cart` | Menu, Product detail, Custom cake builder, Set detail, Checkout, Order history, Order details | Product detail, Set detail, Custom cake builder, Checkout, Product listing |
| [Checkout](./05-ecommerce-ui-specification.md#checkout) | `/checkout` | Cart, Sign in and register | Sign in and register, Order confirmation, Cart |
| [Order confirmation](./05-ecommerce-ui-specification.md#order-confirmation) | `/order/[number]/thanks` | Checkout, Track an order, Order details | Track an order, Sign in and register, Home |
| [Track an order](./05-ecommerce-ui-specification.md#track-an-order) | `/track` | Menu, Order confirmation | Order confirmation |
| [Sign in and register](./05-ecommerce-ui-specification.md#sign-in-and-register) | `/login, /register` | Menu, Checkout, Order confirmation | Checkout, Profile |
| [Profile](./05-ecommerce-ui-specification.md#profile) | `/account` | Menu, Sign in and register, Order history, Order details, Saved addresses | Saved addresses, Order history, Home |
| [Order history](./05-ecommerce-ui-specification.md#order-history) | `/account/orders` | Menu, Profile, Order details, Saved addresses | Order details, Cart, Product listing, Saved addresses, Profile, Home |
| [Order details](./05-ecommerce-ui-specification.md#order-details) | `/account/orders/[number]` | Order history | Order confirmation, Cart, Order history, Saved addresses, Profile, Home |
| [Saved addresses](./05-ecommerce-ui-specification.md#saved-addresses) | `/account/addresses` | Menu, Profile, Order history, Order details | Order history, Profile, Home |

### OMS pages

| Page | Route | Arrives from | Leads to |
|---|---|---|---|
| [Dashboard](./04-oms-ui-specification.md#dashboard) | `/dashboard` | Menu, Sign in | Inventory overview, Production board, Order list, Delivery and pickup schedule, Sales report, Delivery details |
| [Order list](./04-oms-ui-specification.md#order-list) | `/order` | Menu, Dashboard, Order details, Create order, Sales report, Order report | Order details, Create order |
| [Order details](./04-oms-ui-specification.md#order-details) | `/order/[id]` | Order list, Create order, Customer profile, Stock movements, Production details, Delivery and pickup schedule, Delivery details | Product detail, Production details, Delivery details, Customer profile, Order list |
| [Create order](./04-oms-ui-specification.md#create-order) | `/order/create` | Menu, Order list, Customer profile | Order details, Order list |
| [Customer list](./04-oms-ui-specification.md#customer-list) | `/customer` | Menu, Customer profile | Customer profile |
| [Customer profile](./04-oms-ui-specification.md#customer-profile) | `/customer/[id]` | Order details, Customer list | Create order, Order details, Customer list |
| [Discount list](./04-oms-ui-specification.md#discount-list) | `/discount` | Menu, Create or edit discount | Create or edit discount |
| [Create or edit discount](./04-oms-ui-specification.md#create-or-edit-discount) | `/discount/create, /discount/edit/[id]` | Discount list | Discount list |
| [Product list](./04-oms-ui-specification.md#product-list) | `/product` | Menu, Product detail, Create or edit product, Product categories, Product tags, Option groups | Product detail, Create or edit product |
| [Product detail](./04-oms-ui-specification.md#product-detail) | `/product/[id]` | Order details, Product list, Create or edit product, Inventory overview | Create or edit product, Product list |
| [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product) | `/product/create, /product/edit/[id]` | Product list, Product detail | Product detail, Product list |
| [Product categories](./04-oms-ui-specification.md#product-categories) | `/product-category` | Menu | Product list |
| [Product tags](./04-oms-ui-specification.md#product-tags) | `/product-tag` | Menu | Product list |
| [Option groups](./04-oms-ui-specification.md#option-groups) | `/product-variant` | Menu | Product list |
| [Set list](./04-oms-ui-specification.md#set-list) | `/product-set` | Menu, Create or edit set | Create or edit set |
| [Create or edit set](./04-oms-ui-specification.md#create-or-edit-set) | `/product-set/create, /product-set/edit/[id]` | Set list | Set list |
| [Inventory overview](./04-oms-ui-specification.md#inventory-overview) | `/inventory` | Menu, Dashboard, Ingredient list, Stock movements | Ingredient list, Stock movements, Product detail |
| [Ingredient list](./04-oms-ui-specification.md#ingredient-list) | `/inventory/ingredient` | Inventory overview | Inventory overview |
| [Stock movements](./04-oms-ui-specification.md#stock-movements) | `/inventory/movement` | Inventory overview, Inventory report | Order details, Inventory overview |
| [Production board](./04-oms-ui-specification.md#production-board) | `/production` | Menu, Dashboard, Production calendar, My tasks, Production details | Production calendar, My tasks, Production details |
| [Production calendar](./04-oms-ui-specification.md#production-calendar) | `/production/calendar` | Production board, My tasks | Production board, My tasks, Production details |
| [My tasks](./04-oms-ui-specification.md#my-tasks) | `/production/task` | Production board, Production calendar | Production calendar, Production board, Production details |
| [Production details](./04-oms-ui-specification.md#production-details) | `/production/[id]` | Order details, Production board, Production calendar, My tasks, Staff profile, Production report | Order details, Production board |
| [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule) | `/delivery` | Menu, Dashboard, Delivery details | Delivery details, Order details |
| [Delivery details](./04-oms-ui-specification.md#delivery-details) | `/delivery/[id]` | Dashboard, Order details, Delivery and pickup schedule | Order details, Delivery and pickup schedule |
| [Staff list](./04-oms-ui-specification.md#staff-list) | `/staff` | Menu, Staff profile, Roles and permissions | Staff profile, Roles and permissions |
| [Staff profile](./04-oms-ui-specification.md#staff-profile) | `/staff/[id]` | Staff list | Production details, Staff list |
| [Roles and permissions](./04-oms-ui-specification.md#roles-and-permissions) | `/staff/role` | Staff list | Staff list |
| [Sales report](./04-oms-ui-specification.md#sales-report) | `/report/sales` | Menu, Dashboard, Order report, Inventory report, Production report | Order list, Production report, Inventory report, Order report |
| [Order report](./04-oms-ui-specification.md#order-report) | `/report/order` | Sales report, Inventory report, Production report | Order list, Production report, Inventory report, Sales report |
| [Inventory report](./04-oms-ui-specification.md#inventory-report) | `/report/inventory` | Sales report, Order report, Production report | Stock movements, Production report, Sales report, Order report |
| [Production report](./04-oms-ui-specification.md#production-report) | `/report/production` | Sales report, Order report, Inventory report | Production details, Inventory report, Sales report, Order report |
| [Store profile](./04-oms-ui-specification.md#store-profile) | `/setting` | Menu, General settings, Display preferences | Display preferences, General settings |
| [General settings](./04-oms-ui-specification.md#general-settings) | `/setting/general` | Store profile, Display preferences | Display preferences, Store profile |
| [Display preferences](./04-oms-ui-specification.md#display-preferences) | `/setting/display` | Menu, Store profile, General settings | General settings, Store profile |
| [Sign in](./04-oms-ui-specification.md#sign-in) | `/login` | Opening the OMS signed out, sign out | Dashboard |

## Dead ends to avoid

| Screen | Way out |
|---|---|
| Page not found | Storefront: search and best sellers. OMS: start page |
| No permission | Who to ask, and the start page |
| Empty list | The action that fills it, or clearing filters |
| Cancelled order | Order again, or contact the shop |
| Expired link | Ask for a new one |
| Print view | Opens in its own tab; closing it returns |
