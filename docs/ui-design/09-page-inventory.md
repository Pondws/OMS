# Page inventory

> **For the OMS, use [the oms folder](./oms/00-overview.md).** It replaces the OMS pages listed here. Statuses, roles and pages changed there.

36 OMS pages and 14 storefront pages. OMS routes follow the style already in `apps/admin`: singular names, `/create` and `/edit/[id]`. Storefront routes use the plural, since customers read and share them.

**Build order:** 1 is first. Order management comes first, since it is the core of the system; reports come last because they need data.

## OMS

| Section | Page | Route | State | Layout | Build order |
|---|---|---|---|---|---|
| Overview | [Dashboard](./04-oms-ui-specification.md#dashboard) | `/dashboard` | Placeholder exists | Report | 2 |
| Sales | [Order list](./04-oms-ui-specification.md#order-list) | `/order` | New | List | 1 |
| Sales | [Order details](./04-oms-ui-specification.md#order-details) | `/order/[id]` | New | Detail | 1 |
| Sales | [Create order](./04-oms-ui-specification.md#create-order) | `/order/create` | New (gap in the brief) | Form | 1 |
| Sales | [Customer list](./04-oms-ui-specification.md#customer-list) | `/customer` | New | List | 2 |
| Sales | [Customer profile](./04-oms-ui-specification.md#customer-profile) | `/customer/[id]` | New | Detail | 2 |
| Sales | [Discount list](./04-oms-ui-specification.md#discount-list) | `/discount` | New | List | 3 |
| Sales | [Create or edit discount](./04-oms-ui-specification.md#create-or-edit-discount) | `/discount/create, /discount/edit/[id]` | New | Form | 3 |
| Catalog | [Product list](./04-oms-ui-specification.md#product-list) | `/product` | Page exists, table not connected | List | 1 |
| Catalog | [Product detail](./04-oms-ui-specification.md#product-detail) | `/product/[id]` | New | Detail | 2 |
| Catalog | [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product) | `/product/create, /product/edit/[id]` | Create exists | Form | 1 |
| Catalog | [Product categories](./04-oms-ui-specification.md#product-categories) | `/product-category` | Exists | List | 1 |
| Catalog | [Product tags](./04-oms-ui-specification.md#product-tags) | `/product-tag` | Exists | List | 1 |
| Catalog | [Option groups](./04-oms-ui-specification.md#option-groups) | `/product-variant` | Exists, shown as "กลุ่มตัวเลือก" | List | 1 |
| Catalog | [Set list](./04-oms-ui-specification.md#set-list) | `/product-set` | New | List | 3 |
| Catalog | [Create or edit set](./04-oms-ui-specification.md#create-or-edit-set) | `/product-set/create, /product-set/edit/[id]` | New | Form | 3 |
| Operations | [Inventory overview](./04-oms-ui-specification.md#inventory-overview) | `/inventory` | Exists for products | List | 1 |
| Operations | [Ingredient list](./04-oms-ui-specification.md#ingredient-list) | `/inventory/ingredient` | New | List | 3 |
| Operations | [Stock movements](./04-oms-ui-specification.md#stock-movements) | `/inventory/movement` | New | List | 3 |
| Operations | [Production board](./04-oms-ui-specification.md#production-board) | `/production` | New | Board | 2 |
| Operations | [Production calendar](./04-oms-ui-specification.md#production-calendar) | `/production/calendar` | New | Board | 3 |
| Operations | [My tasks](./04-oms-ui-specification.md#my-tasks) | `/production/task` | New | List | 3 |
| Operations | [Production details](./04-oms-ui-specification.md#production-details) | `/production/[id]` | New | Detail | 2 |
| Operations | [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule) | `/delivery` | New | Board | 2 |
| Operations | [Delivery details](./04-oms-ui-specification.md#delivery-details) | `/delivery/[id]` | New | Detail | 2 |
| Business | [Staff list](./04-oms-ui-specification.md#staff-list) | `/staff` | New (replaces the dead `/user` link) | List | 3 |
| Business | [Staff profile](./04-oms-ui-specification.md#staff-profile) | `/staff/[id]` | New | Detail | 4 |
| Business | [Roles and permissions](./04-oms-ui-specification.md#roles-and-permissions) | `/staff/role` | New | Form | 4 |
| Business | [Sales report](./04-oms-ui-specification.md#sales-report) | `/report/sales` | New | Report | 4 |
| Business | [Order report](./04-oms-ui-specification.md#order-report) | `/report/order` | New | Report | 4 |
| Business | [Inventory report](./04-oms-ui-specification.md#inventory-report) | `/report/inventory` | New | Report | 4 |
| Business | [Production report](./04-oms-ui-specification.md#production-report) | `/report/production` | New | Report | 4 |
| Settings | [Store profile](./04-oms-ui-specification.md#store-profile) | `/setting` | New (fixes a dead link) | Form | 2 |
| Settings | [General settings](./04-oms-ui-specification.md#general-settings) | `/setting/general` | New | Form | 2 |
| Settings | [Display preferences](./04-oms-ui-specification.md#display-preferences) | `/setting/display` | New | Form | 4 |
| Access | [Sign in](./04-oms-ui-specification.md#sign-in) | `/login` | Exists | Form | 1 |

## Storefront

| Section | Page | Route | State | Layout | Build order |
|---|---|---|---|---|---|
| Shop | [Home](./05-ecommerce-ui-specification.md#home) | `/` | New | Full width bands | 1 |
| Shop | [Product listing](./05-ecommerce-ui-specification.md#product-listing) | `/products, /search` | New | Filters at the side, grid beside | 1 |
| Shop | [Product detail](./05-ecommerce-ui-specification.md#product-detail) | `/products/[slug]` | New | Gallery left, choices right | 1 |
| Shop | [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder) | `/custom-cake` | New | Steps left, preview and price right | 2 |
| Shop | [Set detail](./05-ecommerce-ui-specification.md#set-detail) | `/sets/[slug]` | New | Gallery left, items right | 3 |
| Buy | [Cart](./05-ecommerce-ui-specification.md#cart) | `/cart` | New | Items left, total right | 1 |
| Buy | [Checkout](./05-ecommerce-ui-specification.md#checkout) | `/checkout` | New | Form left, summary right | 1 |
| Buy | [Order confirmation](./05-ecommerce-ui-specification.md#order-confirmation) | `/order/[number]/thanks` | New (gap in the brief) | Single column | 1 |
| Account | [Track an order](./05-ecommerce-ui-specification.md#track-an-order) | `/track` | New | Single column | 1 |
| Account | [Sign in and register](./05-ecommerce-ui-specification.md#sign-in-and-register) | `/login, /register` | New (gap in the brief) | Single column | 2 |
| Account | [Profile](./05-ecommerce-ui-specification.md#profile) | `/account` | New | Account | 3 |
| Account | [Order history](./05-ecommerce-ui-specification.md#order-history) | `/account/orders` | New | Account | 2 |
| Account | [Order details](./05-ecommerce-ui-specification.md#order-details) | `/account/orders/[number]` | New | Account | 2 |
| Account | [Saved addresses](./05-ecommerce-ui-specification.md#saved-addresses) | `/account/addresses` | New | Account | 3 |

## Parts of a page, not pages of their own

| The brief lists | Where it lives |
|---|---|
| Order timeline, payment, customer and customization details | Sections of Order details |
| Product variants, options, images | Sections of Create or edit product |
| Set items configuration, customizable items | Sections of Create or edit set |
| Stock adjustment, stock levels | Sheet and columns in Inventory overview |
| Staff assignment | Production board and Production details |
| Delivery schedule, pickup schedule, delivery status | One schedule with a type switch; status on each card |

## Screens every app needs

| Screen | OMS | Storefront |
|---|---|---|
| Not found | Link to the dashboard | Search and best sellers |
| Something went wrong | Retry, and what was saved | Retry, and the shop's phone and LINE |
| No permission | Who to ask | Not used |
| Offline | Banner; editing pauses | Banner; the cart stays readable |

## Pages added beyond the brief

Create order, Product detail in the OMS, My tasks as its own page, Order confirmation, and Sign in and register. Each fills a step that people can't finish without it.
