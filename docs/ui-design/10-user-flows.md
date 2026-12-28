# User flows

> **For the OMS, use [the oms folder](./oms/00-overview.md).** It replaces the OMS flows here. Statuses, roles and pages changed there.

**Status:** proposed, design only. Who does what, in which order, and where each path ends.

Related: screens and buttons in [11-ui-wireflows.md](./11-ui-wireflows.md), exact behavior in [12-interaction-specifications.md](./12-interaction-specifications.md), page links in [13-navigation-map.md](./13-navigation-map.md).

## How to read a flow

| Shape | Means |
|---|---|
| Rounded ends | Where the flow starts or finishes |
| Box | Something the person does or sees |
| Diamond | A decision, by the person or the system |

Every flow lists other ways it can go and what counts as finished. A path never ends without a next step on screen.

## People

| Who | Mostly uses | Wants |
|---|---|---|
| Guest | Storefront, on a phone | A cake by a date, with little typing |
| Customer | Storefront | Repeat orders and tracking |
| Owner | All of the OMS | Overview, money, staff |
| Manager | OMS except roles | Orders out on time |
| Sales | Orders, customers, delivery | Fast, correct orders and payments |
| Kitchen | Production, ingredients, on a tablet | What to make next, without doubt |
| Driver | Delivery, on a phone | Address, phone, done |

These roles are working assumptions. What each can open is in [13-navigation-map.md](./13-navigation-map.md#access-by-role).

## The whole journey

```mermaid
flowchart LR
  subgraph Store[Storefront]
    A[Find or design] --> B[Cart] --> C[Checkout] --> D[Pay] --> T[Track]
  end
  subgraph Office[OMS]
    N[New order] --> P[Payment checked] --> K[Production] --> R[Ready] --> V[Delivery or pickup] --> F[Finished]
  end
  D --> N
  K -.-> T
  V -.-> T
```

## List of flows

| Flow | Name | Who | Finishes when |
|---|---|---|---|
| [E-01](#e-01-browse-for-a-cake) | Browse for a cake | Anyone | On a product page, with price and earliest date in view. |
| [E-02](#e-02-search-filter-and-sort) | Search, filter and sort | Anyone | A product page is open. |
| [E-03](#e-03-choose-options-and-add-to-cart) | Choose options and add to cart | Anyone | The item is in the cart and the count went up. |
| [E-04](#e-04-design-a-custom-cake) | Design a custom cake | Anyone | The cake is in the cart with every choice, and the draft is cleared. |
| [E-05](#e-05-personalize-a-gift-set) | Personalize a gift set | Anyone | The set is one line in the cart, with its items listed under it. |
| [E-06](#e-06-review-and-change-the-cart) | Review and change the cart | Anyone | Every item is available at the price shown, and checkout opens. |
| [E-07](#e-07-check-out) | Check out | Guest or customer | An order number exists. |
| [E-08](#e-08-pay-for-an-order) | Pay for an order | Guest or customer | Payment shows "ชำระแล้ว". |
| [E-09](#e-09-track-an-order) | Track an order | Guest or customer | Sees the status, the expected time and the next step. |
| [E-10](#e-10-sign-in-register-or-stay-a-guest) | Sign in, register or stay a guest | Anyone | Signed in, on the page they came from. |
| [E-11](#e-11-cancel-an-order) | Cancel an order | Guest or customer | Status is "ยกเลิก", and any refund shows in the order. |
| [E-12](#e-12-order-again) | Order again | Customer | Items are in the cart, ready to check. |
| [E-13](#e-13-manage-details-and-addresses) | Manage details and addresses | Customer | Details are saved and used at checkout. |
| [O-01](#o-01-start-the-day) | Start the day | All staff | On the right list for the first task. |
| [O-02](#o-02-create-a-product) | Create a product | Owner, manager | The product page opens, with "ดูหน้าร้าน". |
| [O-03](#o-03-edit-or-retire-a-product) | Edit or retire a product | Owner, manager | Changes show in the shop. |
| [O-04](#o-04-configure-options-and-variants) | Configure options and variants | Owner, manager | Each sellable combination has a price and stock. |
| [O-05](#o-05-configure-a-custom-cake) | Configure a custom cake | Owner, manager | The builder shows the new choices and prices. |
| [O-06](#o-06-create-and-manage-a-set) | Create and manage a set | Owner, manager | The set is on sale. |
| [O-07](#o-07-create-an-order-for-a-customer) | Create an order for a customer | Owner, manager, sales | The order page opens with its number. |
| [O-08](#o-08-process-an-order) | Process an order | Sales, manager | Status is "สำเร็จ" and payment is "ชำระแล้ว". |
| [O-09](#o-09-handle-payments) | Handle payments | Owner, manager, sales | The status matches the money received, and each change has a name and time. |
| [O-10](#o-10-change-or-cancel-an-order) | Change or cancel an order | Owner, manager, sales | The new date shows everywhere. |
| [O-11](#o-11-adjust-stock) | Adjust stock | Owner, manager, kitchen | The number and the history are updated. |
| [O-12](#o-12-manage-ingredients) | Manage ingredients | Owner, manager, kitchen | The list shows what to buy and what to use first. |
| [O-13](#o-13-make-the-cakes) | Make the cakes | Kitchen | Every job for the day is done. |
| [O-14](#o-14-plan-capacity) | Plan capacity | Owner, manager | The shop offers only days that work. |
| [O-15](#o-15-deliver-an-order) | Deliver an order | Driver, sales | Delivered, with name and time. |
| [O-16](#o-16-hand-over-a-pickup) | Hand over a pickup | Sales | Pickup is "รับแล้ว". |
| [O-17](#o-17-manage-customers) | Manage customers | Owner, manager, sales | Details are right, or a new order has started. |
| [O-18](#o-18-run-a-discount) | Run a discount | Owner, manager | The discount is running or planned. |
| [O-19](#o-19-manage-staff-and-permissions) | Manage staff and permissions | Owner | Access matches the job. |
| [O-20](#o-20-read-a-report) | Read a report | Owner, manager | The answer is on screen, in a list, or in a file. |
| [O-21](#o-21-change-shop-settings) | Change shop settings | Owner, manager | The shop shows the new rule. |

## E-commerce flows

### E-01 Browse for a cake

Find a cake that fits an occasion.

- **Who:** Anyone
- **Starts from:** Home, a shared link, a social post, search engine
- **Pages:** [Home](./05-ecommerce-ui-specification.md#home), [Product listing](./05-ecommerce-ui-specification.md#product-listing), [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Set detail](./05-ecommerce-ui-specification.md#set-detail), [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder)
- **Screens:** [W-01](./11-ui-wireflows.md#w-01-browse-and-search)

```mermaid
flowchart TD
A([Home]) --> B{Knows what they want?}
B -->|A category| C[Product listing]
B -->|An occasion| C
B -->|Something unique| D[Custom cake builder]
C --> E{Found one?}
E -->|Yes| F[Product or set detail]
E -->|Not yet| G[Filter or sort] --> C
E -->|Nothing fits| D
F --> H([Ready to choose options])
```

**Other paths**

- Arrives on a product page from a link: header and related products lead to the rest of the shop.
- Product was removed: the page says so and shows best sellers.
- Slow connection: text and prices first, photos after.

**Finished when**

- On a product page, with price and earliest date in view.

### E-02 Search, filter and sort

Narrow many products to a few.

- **Who:** Anyone
- **Starts from:** Search in the header, or any listing
- **Pages:** [Product listing](./05-ecommerce-ui-specification.md#product-listing), [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder)
- **Screens:** [W-01](./11-ui-wireflows.md#w-01-browse-and-search)

```mermaid
flowchart TD
A([Search or listing]) --> B[Type, or pick a suggestion]
B --> C{Results?}
C -->|Some| D[Filter: category, occasion, price, date]
C -->|None| E[Remove a filter, or design a cake]
E --> D
D --> F[Sort]
F --> G[Open a product]
G -->|Back| H[Same place, same filters] --> D
G --> I([Product found])
```

**Other paths**

- Phone: filters wait in a sheet, whose button shows how many results there will be.
- The date filter hides cakes that can't be ready, and says how many it hid.
- The address holds every filter, so a search can be shared.

**Finished when**

- A product page is open.
- Nothing fits, and the person goes to the builder.

### E-03 Choose options and add to cart

Add the right version of a product.

- **Who:** Anyone
- **Starts from:** A product page
- **Pages:** [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Cart](./05-ecommerce-ui-specification.md#cart)
- **Screens:** [W-02](./11-ui-wireflows.md#w-02-choose-options-and-add-to-cart)

```mermaid
flowchart TD
A([Product detail]) --> B[Choose size and other required options]
B --> C{Combination available?}
C -->|No| D[Disabled, with the reason] --> B
C -->|Yes| E[Price, photo and date update]
E --> F[Message, add-ons, quantity: optional]
F --> G[Add to cart]
G --> H{All required answered?}
H -->|No| I[Scroll to the first gap and mark it] --> B
H -->|Yes| J[Added to cart sheet]
J -->|View cart| K([Cart])
J -->|Keep shopping| L([Same page])
```

**Other paths**

- Product has no options: only quantity is asked.
- Sold out for the soonest date: the next date is offered.
- More than the stock left: the amount goes back to the most available, with a note.
- Adding fails: nothing is lost, and the button offers retry.

**Finished when**

- The item is in the cart and the count went up.

### E-04 Design a custom cake

Build a cake and know its price.

- **Who:** Anyone
- **Starts from:** Menu, Home, or an empty search
- **Pages:** [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder), [Cart](./05-ecommerce-ui-specification.md#cart)
- **Screens:** [W-03](./11-ui-wireflows.md#w-03-design-a-custom-cake)

```mermaid
flowchart TD
A([Open builder]) --> B{Saved draft?}
B -->|Continue| C[Last step]
B -->|Start new, or none| D[1 Size]
D --> E[2 Flavor and filling]
E --> F[3 Cream and color]
F --> G[4 Decoration and photos: optional]
G --> H[5 Message: optional]
H --> I[6 Review]
C --> I
I -->|Edit a step| J[That step] --> I
I --> K{Everything still available?}
K -->|No| L[Name what changed, go to that step] --> I
K -->|Yes| M([In the cart])
```

**Other paths**

- Leaves halfway: the draft stays on this device and is offered next time.
- An earlier change breaks a later answer: that answer is named and asked again.
- A photo fails to upload: the cake can still be added without it, after a warning.
- Message too long for the chosen size: says by how many letters.

**Finished when**

- The cake is in the cart with every choice, and the draft is cleared.

### E-05 Personalize a gift set

Make the set suit the person receiving it.

- **Who:** Anyone
- **Starts from:** A set page
- **Pages:** [Set detail](./05-ecommerce-ui-specification.md#set-detail), [Cart](./05-ecommerce-ui-specification.md#cart)
- **Screens:** [W-04](./11-ui-wireflows.md#w-04-personalize-a-set)

```mermaid
flowchart TD
A([Set detail]) --> B[See what is inside]
B --> C{Anything to change?}
C -->|Swap an item| D[Choose another, see the added price]
C -->|Customize an item| E[Answer its questions]
C -->|No| F[Add-ons: optional]
D --> F
E --> F
F --> G[Add to cart]
G --> H{Any item unfinished?}
H -->|Yes| I[Go to it, say how many are left] --> C
H -->|No| J([In the cart])
```

**Other paths**

- An included item is sold out: its swap choices open first.
- No swap is available: the set can't be added, and similar sets are shown.
- Closing the sheet early keeps the earlier choice.

**Finished when**

- The set is one line in the cart, with its items listed under it.

### E-06 Review and change the cart

Confirm what is being bought.

- **Who:** Anyone
- **Starts from:** Cart in the header, or after adding
- **Pages:** [Cart](./05-ecommerce-ui-specification.md#cart), [Product detail](./05-ecommerce-ui-specification.md#product-detail), [Set detail](./05-ecommerce-ui-specification.md#set-detail), [Custom cake builder](./05-ecommerce-ui-specification.md#custom-cake-builder), [Checkout](./05-ecommerce-ui-specification.md#checkout)
- **Screens:** [W-05](./11-ui-wireflows.md#w-05-cart-checkout-and-payment)

```mermaid
flowchart TD
A([Cart]) --> B{Empty?}
B -->|Yes| C[Best sellers] --> Z([Product page])
B -->|No| D{Anything changed since?}
D -->|Price| E[Accept the new price]
D -->|Sold out| F[Edit or remove]
D -->|No| G[Edit, amount, remove, code]
E --> G
F --> G
G --> H[Checkout]
H --> I([Checkout])
```

**Other paths**

- Remove by mistake: undo for 5 seconds.
- Items with different lead times: the latest date applies to all, and the item that sets it is named.
- Code doesn't apply: the reason is shown, such as a minimum amount.
- Comes back days later: the cart is still there on the same device, or on any device when signed in.

**Finished when**

- Every item is available at the price shown, and checkout opens.

### E-07 Check out

Place the order.

- **Who:** Guest or customer
- **Starts from:** Checkout in the cart
- **Pages:** [Checkout](./05-ecommerce-ui-specification.md#checkout), [Sign in and register](./05-ecommerce-ui-specification.md#sign-in-and-register), [Cart](./05-ecommerce-ui-specification.md#cart), [Order confirmation](./05-ecommerce-ui-specification.md#order-confirmation)
- **Screens:** [W-05](./11-ui-wireflows.md#w-05-cart-checkout-and-payment)

```mermaid
flowchart TD
A([Checkout]) --> B{Signed in?}
B -->|Yes| C[Contact filled in]
B -->|No| D[Type contact, or sign in]
C --> E{Delivery or pickup?}
D --> E
E -->|Delivery| F[Address]
F --> G{In the delivery area?}
G -->|No| H[Offer pickup or another address] --> E
G -->|Yes| I[Date and time]
E -->|Pickup| I
I --> J[Payment method]
J --> K[Pay]
K --> L{Accepted?}
L -->|Slot taken| I
L -->|Item sold out| M([Back to cart])
L -->|Yes| N([Order confirmation])
```

**Other paths**

- Leaves and returns in the same visit: answers are still there.
- Connection drops while sending: the button checks whether the order exists before allowing another try.
- Empty cart: goes to the cart page.

**Finished when**

- An order number exists.
- The person returns to the cart to fix an item.

### E-08 Pay for an order

Finish payment.

- **Who:** Guest or customer
- **Starts from:** Pay in checkout, or Pay now on an unpaid order
- **Pages:** [Checkout](./05-ecommerce-ui-specification.md#checkout), [Order confirmation](./05-ecommerce-ui-specification.md#order-confirmation), [Track an order](./05-ecommerce-ui-specification.md#track-an-order), [Order details](./05-ecommerce-ui-specification.md#order-details)
- **Screens:** [W-05](./11-ui-wireflows.md#w-05-cart-checkout-and-payment)

```mermaid
flowchart TD
A([Payment method chosen]) --> B{Which one?}
B -->|Card| C[Provider's fields]
C --> D{Approved?}
D -->|No| E[Reason; try again or change method] --> B
D -->|Yes| Z([Paid])
B -->|PromptPay| F[QR, amount, time left]
F --> G{Paid in time?}
G -->|Yes| H[Page updates by itself] --> Z
G -->|No| I[New QR] --> F
G -->|Paid, not detected| J[Upload slip]
B -->|Transfer| K[Account number and amount] --> J
J --> L([Waiting for slip review])
L -->|Approved| Z
L -->|Refused| M[Reason shown] --> J
```

**Other paths**

- Closes the page: the order stays, and can be paid from tracking or the account.
- Pays the wrong amount: staff record what arrived, and the page shows the balance.
- Pays twice: the extra is shown as money to return.

**Finished when**

- Payment shows "ชำระแล้ว".
- Payment shows "รอตรวจสลิป", with nothing more to do.

### E-09 Track an order

Know where the order is.

- **Who:** Guest or customer
- **Starts from:** Link in a message, the footer, or the account
- **Pages:** [Track an order](./05-ecommerce-ui-specification.md#track-an-order), [Order confirmation](./05-ecommerce-ui-specification.md#order-confirmation), [Order history](./05-ecommerce-ui-specification.md#order-history), [Order details](./05-ecommerce-ui-specification.md#order-details)
- **Screens:** [W-06](./11-ui-wireflows.md#w-06-account-and-tracking)

```mermaid
flowchart TD
A([Link from a message]) --> D[Order and progress]
B([Footer]) --> C[Order number and phone]
C --> E{Match?}
E -->|No| F[One message for both fields, shop contact] --> C
E -->|Yes| D
G([Account]) --> D
D --> H{Needs something?}
H -->|Payment| I[Pay now]
H -->|Help| J[Phone or LINE]
H -->|No| K([Knows the status])
```

**Other paths**

- Delivery failed: shows the reason and the new date.
- Cancelled: shows when, why and the refund.
- Page left open: refreshes by itself, and shows when it last did.

**Finished when**

- Sees the status, the expected time and the next step.

### E-10 Sign in, register or stay a guest

Get into an account without losing progress.

- **Who:** Anyone
- **Starts from:** Account in the header, checkout, or after an order
- **Pages:** [Sign in and register](./05-ecommerce-ui-specification.md#sign-in-and-register), [Checkout](./05-ecommerce-ui-specification.md#checkout), [Profile](./05-ecommerce-ui-specification.md#profile)
- **Screens:** [W-05](./11-ui-wireflows.md#w-05-cart-checkout-and-payment)

```mermaid
flowchart TD
A([Account needed]) --> B{Has an account?}
B -->|Yes| C[Sign in]
B -->|No| D[Register]
B -->|Prefers not to| E([Guest checkout])
C --> F{Correct?}
F -->|No| G[One message] --> H[Forgot password] --> I[Link sent] --> J[Set password]
F -->|Yes| K([Back where they were])
D --> L{Already registered?}
L -->|Yes| C
L -->|No| K
J --> K
```

**Other paths**

- A guest cart joins the account cart. If both have items, both are kept.
- Registers after ordering: that order joins the account.
- Link expired: offers a new one.

**Finished when**

- Signed in, on the page they came from.
- Checking out as a guest.

### E-11 Cancel an order

Stop an order in time.

- **Who:** Guest or customer
- **Starts from:** Order details in the account
- **Pages:** [Order details](./05-ecommerce-ui-specification.md#order-details), [Track an order](./05-ecommerce-ui-specification.md#track-an-order)
- **Screens:** [W-06](./11-ui-wireflows.md#w-06-account-and-tracking)

```mermaid
flowchart TD
A([Order details]) --> B{Production started?}
B -->|Yes| C([Contact the shop])
B -->|No| D[Cancel order]
D --> E[Choose a reason]
E --> F{Already paid?}
F -->|No| G([Cancelled])
F -->|Yes| H([Cancelled, refund on its way])
```

**Other paths**

- Production starts while the dialog is open: it says so and offers contact.
- Guests cancel by contacting the shop, because tracking doesn't prove who they are.
- Changing the date is done by the shop, since it affects the kitchen.

**Finished when**

- Status is "ยกเลิก", and any refund shows in the order.
- The shop has been contacted.

### E-12 Order again

Repeat a past order.

- **Who:** Customer
- **Starts from:** Order history or order details
- **Pages:** [Order history](./05-ecommerce-ui-specification.md#order-history), [Order details](./05-ecommerce-ui-specification.md#order-details), [Cart](./05-ecommerce-ui-specification.md#cart)
- **Screens:** [W-06](./11-ui-wireflows.md#w-06-account-and-tracking)

```mermaid
flowchart TD
A([Past order]) --> B[Order again]
B --> C{All still sold?}
C -->|All| D[In the cart at today's prices]
C -->|Some| E[List what is missing] --> D
C -->|None| F([Stay, with similar products])
D --> G([Cart])
```

**Other paths**

- A custom cake whose option is gone comes back as a draft to finish.
- Prices changed: the new price is marked.

**Finished when**

- Items are in the cart, ready to check.

### E-13 Manage details and addresses

Keep details ready for next time.

- **Who:** Customer
- **Starts from:** Account menu
- **Pages:** [Profile](./05-ecommerce-ui-specification.md#profile), [Saved addresses](./05-ecommerce-ui-specification.md#saved-addresses)
- **Screens:** [W-06](./11-ui-wireflows.md#w-06-account-and-tracking)

```mermaid
flowchart TD
A([Account]) --> B{What?}
B -->|Name, phone, password| C[Edit in place] --> D[Save]
B -->|Address| E[Add, edit or delete]
E --> F{In the delivery area?}
F -->|No| G[Saved, marked pickup only]
F -->|Yes| D
D --> H([Saved])
G --> H
```

**Other paths**

- Deletes the default address: the next one becomes default.
- Orders already placed keep their old address.

**Finished when**

- Details are saved and used at checkout.

## OMS flows

### O-01 Start the day

See what needs doing.

- **Who:** All staff
- **Starts from:** Sign in page, or a bookmarked page
- **Pages:** [Sign in](./04-oms-ui-specification.md#sign-in), [Dashboard](./04-oms-ui-specification.md#dashboard), [Production board](./04-oms-ui-specification.md#production-board), [Order list](./04-oms-ui-specification.md#order-list), [Inventory overview](./04-oms-ui-specification.md#inventory-overview), [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule)
- **Screens:** [W-07](./11-ui-wireflows.md#w-07-oms-shell-and-alerts)

```mermaid
flowchart TD
A([Open the OMS]) --> B{Signed in?}
B -->|No| C[Sign in] --> D{Correct?}
D -->|No| E[One message] --> C
D -->|Yes| F[Start page for the role]
B -->|Yes| F
F --> G{Anything urgent?}
G -->|Late jobs| H([Production board])
G -->|Slips| I([Orders waiting for review])
G -->|Low stock| J([Inventory])
G -->|No| K([Today's deliveries])
```

**Other paths**

- New staff arrive from an invite link and set a password first.
- Opened a link while signed out: goes to that page after signing in.
- Session ends while working: sign in again in a dialog, with typed data kept.

**Finished when**

- On the right list for the first task.

### O-02 Create a product

Put something on sale.

- **Who:** Owner, manager
- **Starts from:** Create product in the product list
- **Pages:** [Product list](./04-oms-ui-specification.md#product-list), [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product), [Product detail](./04-oms-ui-specification.md#product-detail), [Product categories](./04-oms-ui-specification.md#product-categories), [Product tags](./04-oms-ui-specification.md#product-tags)
- **Screens:** [W-08](./11-ui-wireflows.md#w-08-products-options-and-variants)

```mermaid
flowchart TD
A([Product list]) --> B[Create product]
B --> C[Category type]
C --> D{Which?}
D -->|Fixed, Bakery| E[Name, photos, options, prices]
D -->|Custom| F([O-05 Configure a custom cake])
D -->|Set| G([O-06 Create a set])
E --> H[Lead time, allergens, tags]
H --> I[Save]
I --> J{Errors?}
J -->|Yes| K[First one focused, list on top] --> E
J -->|No| L{Photo and price ready?}
L -->|Yes| M([On sale])
L -->|No| N([Saved, off sale])
```

**Other paths**

- Category or tag is missing: create it on its own page first; the form keeps what was typed.
- Copies a similar product and changes the differences.
- Leaves with changes: asked first.
- A photo fails: the rest is saved, and that tile offers retry.

**Finished when**

- The product page opens, with "ดูหน้าร้าน".
- Saved off sale, with what is missing listed.

### O-03 Edit or retire a product

Change or stop selling something.

- **Who:** Owner, manager
- **Starts from:** Product list or product page
- **Pages:** [Product list](./04-oms-ui-specification.md#product-list), [Product detail](./04-oms-ui-specification.md#product-detail), [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product)
- **Screens:** [W-08](./11-ui-wireflows.md#w-08-products-options-and-variants)

```mermaid
flowchart TD
A([Product]) --> B{What is needed?}
B -->|Change details| C[Edit] --> D[Save] --> E([Updated])
B -->|Stop for now| F[Switch off sale] --> G([Hidden in the shop])
B -->|Remove| H[Delete]
H --> I{In open orders or a set?}
I -->|Yes| J[Show where; offer switch off] --> F
I -->|No| K[Confirm] --> L([Deleted])
```

**Other paths**

- Orders already placed keep the old name, choices and price.
- In a customer's cart: the change is marked there.
- Switched off by mistake: undo for 5 seconds.

**Finished when**

- Changes show in the shop.
- The product no longer shows in the shop.

### O-04 Configure options and variants

Offer choices with the right price and stock.

- **Who:** Owner, manager
- **Starts from:** Option groups, or the product form
- **Pages:** [Option groups](./04-oms-ui-specification.md#option-groups), [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product), [Product detail](./04-oms-ui-specification.md#product-detail)
- **Screens:** [W-08](./11-ui-wireflows.md#w-08-products-options-and-variants)

```mermaid
flowchart TD
A([Option groups]) --> B[Create group: Size]
B --> C[Add values: 1 lb, 2 lb]
C --> D[Save]
D --> E[Open the product form]
E --> F[Add the group]
F --> G[Tick the values this product offers]
G --> H[Variant table is built]
H --> I[Price, stock and SKU per row]
I --> J{Any row not sold?}
J -->|Yes| K[Switch that row off] --> L
J -->|No| L[Preview]
L --> M[Save]
M --> N([Customers see the options])
```

**Other paths**

- Group is missing while editing a product: create it in a new tab, and the list refreshes.
- Editing a group used elsewhere: the affected products are listed before saving.
- Removing a value that has stock or orders: switch it off instead.
- Many rows: fill prices down, then fix the exceptions.

**Finished when**

- Each sellable combination has a price and stock.

### O-05 Configure a custom cake

Decide what the builder offers and what it costs.

- **Who:** Owner, manager
- **Starts from:** Create product, type Custom
- **Pages:** [Create or edit product](./04-oms-ui-specification.md#create-or-edit-product), [Option groups](./04-oms-ui-specification.md#option-groups), [Product detail](./04-oms-ui-specification.md#product-detail)
- **Screens:** [W-08](./11-ui-wireflows.md#w-08-products-options-and-variants)

```mermaid
flowchart TD
A([Category type: Custom]) --> B[Base price and servings by size]
B --> C[Flavors and fillings]
C --> D[Creams and colors]
D --> E[Decorations and how many]
E --> F[Message length by size; photos on or off]
F --> G[Added price for each answer]
G --> H[Answers that can't go together]
H --> I[Preview as a customer]
I --> J{Right?}
J -->|No| B
J -->|Yes| K[Save]
K --> L([The builder is live])
```

**Other paths**

- A flavor runs out: switch the value off, and the builder shows the reason.
- A step with no answers, such as fillings, is left out of the builder.
- A required step with no answers blocks going on sale.

**Finished when**

- The builder shows the new choices and prices.

### O-06 Create and manage a set

Sell several products together.

- **Who:** Owner, manager
- **Starts from:** Create set in the set list
- **Pages:** [Set list](./04-oms-ui-specification.md#set-list), [Create or edit set](./04-oms-ui-specification.md#create-or-edit-set)
- **Screens:** [W-09](./11-ui-wireflows.md#w-09-product-sets)

```mermaid
flowchart TD
A([Set list]) --> B[Create set]
B --> C[Add at least 2 products]
C --> D[For each: fixed, swap or customize]
D -->|Swap| E[Choices and added price]
D -->|Customize| F[Questions left open]
D -->|Fixed| G[Nothing more]
E --> H[Set price and saving]
F --> H
G --> H
H --> I[Save]
I --> J([On sale])
```

**Other paths**

- A product in the set goes off sale: the set shows a warning, and stays on sale only if a swap exists.
- Price is above the separate total: a warning, not a block.
- Copies last season's set and changes the items.

**Finished when**

- The set is on sale.
- Saved off sale, with what is missing.

### O-07 Create an order for a customer

Take an order by phone, LINE or at the counter.

- **Who:** Owner, manager, sales
- **Starts from:** Create order in the top bar, or a customer profile
- **Pages:** [Create order](./04-oms-ui-specification.md#create-order), [Customer profile](./04-oms-ui-specification.md#customer-profile), [Order details](./04-oms-ui-specification.md#order-details)
- **Screens:** [W-10](./11-ui-wireflows.md#w-10-create-an-order)

```mermaid
flowchart TD
A([Create order]) --> B[Find by phone number]
B --> C{Found?}
C -->|No| D[Add the customer] --> E
C -->|Yes| E[Add items and answer options]
E --> F[Delivery or pickup, date]
F --> G{Day full?}
G -->|Yes| H[Other day, or take it with a reason] --> I
G -->|No| I[Payment: later, cash, transfer, PromptPay]
I --> J[Create order]
J --> K([Order details])
```

**Other paths**

- The customer is still deciding: nothing is saved until Create order, and leaving asks first.
- Paid in cash: recorded at once.
- Slot filled meanwhile: only the date is asked again.

**Finished when**

- The order page opens with its number.

### O-08 Process an order

Move an order from new to finished.

- **Who:** Sales, manager
- **Starts from:** Order list, dashboard or an alert
- **Pages:** [Order list](./04-oms-ui-specification.md#order-list), [Order details](./04-oms-ui-specification.md#order-details), [Production board](./04-oms-ui-specification.md#production-board), [Delivery details](./04-oms-ui-specification.md#delivery-details)
- **Screens:** [W-11](./11-ui-wireflows.md#w-11-order-payment-and-changes)

```mermaid
flowchart TD
A([New order]) --> B{Paid?}
B -->|Slip waiting| C[Review slip]
B -->|Yes| D[Confirmed]
B -->|No| E[Wait, or accept without payment]
C -->|Approve| D
C -->|Refuse| E
E --> D
D --> F[Start production]
F --> G[Kitchen works: O-13]
G --> H[Ready]
H -->|Delivery| I[Send out: O-15]
H -->|Pickup| J[Hand over: O-16]
I --> K([Finished])
J --> K
```

**Other paths**

- Card and PromptPay payments confirm the order without staff.
- All jobs done: the order becomes ready by itself, with a message and undo.
- A balance remains at the end: shown before closing.
- Two people edit at once: the second sees "มีคนแก้ไขแล้ว" and the new version.

**Finished when**

- Status is "สำเร็จ" and payment is "ชำระแล้ว".

### O-09 Handle payments

Make the payment status true.

- **Who:** Owner, manager, sales
- **Starts from:** Order details, or the slips view
- **Pages:** [Order details](./04-oms-ui-specification.md#order-details), [Order list](./04-oms-ui-specification.md#order-list)
- **Screens:** [W-11](./11-ui-wireflows.md#w-11-order-payment-and-changes)

```mermaid
flowchart TD
A([Order details]) --> B{What happened?}
B -->|Slip arrived| C[Review slip]
C --> D{Amount right?}
D -->|Yes| E([Paid])
D -->|Different| F[Record what arrived] --> G([Balance due])
D -->|Not valid| H[Refuse with a reason] --> I([Unpaid, customer told])
B -->|Cash or transfer seen| J[Record payment] --> K{Balance zero?}
K -->|Yes| E
K -->|No| G
B -->|Money must go back| L[Refund: amount and reason] --> M([Refunded])
```

**Other paths**

- Many slips waiting: "ถัดไป" moves through them without closing.
- Part refund: payment stays paid, and the refund shows in the history.
- Approved by mistake: undo for 5 seconds, then only a refund or a new entry can correct it.

**Finished when**

- The status matches the money received, and each change has a name and time.

### O-10 Change or cancel an order

Change plans without losing track.

- **Who:** Owner, manager, sales
- **Starts from:** More menu on the order
- **Pages:** [Order details](./04-oms-ui-specification.md#order-details)
- **Screens:** [W-11](./11-ui-wireflows.md#w-11-order-payment-and-changes)

```mermaid
flowchart TD
A([More menu]) --> B{Change or cancel?}
B -->|Date| C[New date and reason]
C --> D{Day full?}
D -->|Yes| E[Confirm with a reason] --> F([Date changed, job moved])
D -->|No| F
B -->|Cancel| G{Production started?}
G -->|Yes, not a manager| H([Ask a manager])
G -->|No, or a manager| I[Reason]
I --> J{Paid?}
J -->|Yes| K[Refund now or later] --> L([Cancelled])
J -->|No| L
```

**Other paths**

- Ingredients already used: the person decides whether to record waste.
- Cancelled orders can't be reopened. Copying it makes a new one.

**Finished when**

- The new date shows everywhere.
- Cancelled, with a reason and any refund.

### O-11 Adjust stock

Make the number match the shelf.

- **Who:** Owner, manager, kitchen
- **Starts from:** Inventory, a product page, or a low stock alert
- **Pages:** [Inventory overview](./04-oms-ui-specification.md#inventory-overview), [Product detail](./04-oms-ui-specification.md#product-detail), [Stock movements](./04-oms-ui-specification.md#stock-movements)
- **Screens:** [W-12](./11-ui-wireflows.md#w-12-stock-and-ingredients)

```mermaid
flowchart TD
A([Inventory]) --> B[Open the item]
B --> C{Why?}
C -->|Delivery arrived| D[Receive: amount]
C -->|Broken or expired| E[Damaged: amount and note]
C -->|Counted the shelf| F[Count: the real number and note]
D --> G[Check the result shown]
E --> G
F --> H{Very different?}
H -->|Yes| I[Confirm] --> G
H -->|No| G
G --> J[Save]
J --> K{Changed meanwhile?}
K -->|Yes| L[Show the new number] --> G
K -->|No| M([Updated, with history])
```

**Other paths**

- Wrong entry: make a second one. History is never edited.
- Result would be under 0: blocked, with the most that can be removed.
- Several items: the sheet stays open while rows are chosen.

**Finished when**

- The number and the history are updated.

### O-12 Manage ingredients

Never run out of the basics.

- **Who:** Owner, manager, kitchen
- **Starts from:** Ingredients tab
- **Pages:** [Ingredient list](./04-oms-ui-specification.md#ingredient-list), [Stock movements](./04-oms-ui-specification.md#stock-movements)
- **Screens:** [W-12](./11-ui-wireflows.md#w-12-stock-and-ingredients)

```mermaid
flowchart TD
A([Ingredient list]) --> B{What?}
B -->|New| C[Name, unit, reorder point] --> D([Added])
B -->|Delivery| E[Receive, with expiry date] --> F([Updated])
B -->|Check| G[Filter: low or expiring]
G --> H[Use first, reorder, or write off] --> F
```

**Other paths**

- Unit is wrong after the first movement: switch it off and add a new one.
- Expired: offered as damaged with the note filled in.

**Finished when**

- The list shows what to buy and what to use first.

### O-13 Make the cakes

Finish today's jobs on time.

- **Who:** Kitchen
- **Starts from:** Production board or My tasks
- **Pages:** [Production board](./04-oms-ui-specification.md#production-board), [My tasks](./04-oms-ui-specification.md#my-tasks), [Production details](./04-oms-ui-specification.md#production-details)
- **Screens:** [W-13](./11-ui-wireflows.md#w-13-production)

```mermaid
flowchart TD
A([Board for today]) --> B[Open the first job by due time]
B --> C[Read size, choices, message, allergies]
C --> D{Anything unclear?}
D -->|Yes| E[Report a problem] --> F([Sales sees it and contacts the customer])
D -->|No| G[Assign, then Baking]
G --> H[Decorating]
H --> I[Check]
I --> J{Good?}
J -->|No| H
J -->|Yes| K[Done]
K --> L{Last job of the order?}
L -->|Yes| M([Order is ready])
L -->|No| N([Next job])
```

**Other paths**

- Wet hands or no mouse: the stage button moves a card without dragging.
- Late: the card shows time and an icon, and the dashboard counts it.
- Moved by mistake: undo, or choose an earlier stage.
- No connection: ticks show "ยังไม่บันทึก" and are sent later.

**Finished when**

- Every job for the day is done.

### O-14 Plan capacity

Take only what the kitchen can make.

- **Who:** Owner, manager
- **Starts from:** Production calendar
- **Pages:** [Production calendar](./04-oms-ui-specification.md#production-calendar), [General settings](./04-oms-ui-specification.md#general-settings), [Order details](./04-oms-ui-specification.md#order-details)
- **Screens:** [W-13](./11-ui-wireflows.md#w-13-production)

```mermaid
flowchart TD
A([Calendar]) --> B[See jobs against the limit]
B --> C{Problem day?}
C -->|Too full| D[Open the day]
D --> E[Move jobs, or raise the limit]
C -->|Holiday| F[Close the day]
F --> G{Orders already booked?}
G -->|Yes| H[List them to move] --> I([Saved])
G -->|No| I
E --> I
```

**Other paths**

- Limit set below booked jobs: those orders stay, and no new ones are taken.

**Finished when**

- The shop offers only days that work.

### O-15 Deliver an order

Hand the cake to the right person.

- **Who:** Driver, sales
- **Starts from:** Delivery schedule
- **Pages:** [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule), [Delivery details](./04-oms-ui-specification.md#delivery-details), [Order details](./04-oms-ui-specification.md#order-details)
- **Screens:** [W-14](./11-ui-wireflows.md#w-14-delivery-and-pickup)

```mermaid
flowchart TD
A([Schedule]) --> B{Order ready?}
B -->|No| C[Waits, with the kitchen stage shown] --> B
B -->|Yes| D[Assign a driver]
D --> E[Send out]
E --> F[Call, open the map]
F --> G{Delivered?}
G -->|Yes| H[Collect any balance]
H --> I[Receiver name and photo] --> J([Delivered, order finished])
G -->|No| K[Reason]
K --> L{Next?}
L -->|New date| M([Rescheduled])
L -->|Return| N([Back at the shop, ready])
```

**Other paths**

- No signal at the door: the photo and name are kept and sent later.
- Someone else receives it: their name is recorded.
- Driver changes: reassign until it is delivered.

**Finished when**

- Delivered, with name and time.
- A new date is set, and the customer can see it.

### O-16 Hand over a pickup

Give the right order at the counter.

- **Who:** Sales
- **Starts from:** Delivery schedule, pickup view
- **Pages:** [Delivery and pickup schedule](./04-oms-ui-specification.md#delivery-and-pickup-schedule), [Order details](./04-oms-ui-specification.md#order-details)
- **Screens:** [W-14](./11-ui-wireflows.md#w-14-delivery-and-pickup)

```mermaid
flowchart TD
A([Customer arrives]) --> B[Search by number, name or phone]
B --> C{Found today?}
C -->|No| D[Search all days] --> E
C -->|Yes| E{Ready?}
E -->|No| F([Show the stage and expected time])
E -->|Yes| G{Balance due?}
G -->|Yes| H[Record payment] --> I
G -->|No| I[Check name and items]
I --> J([Collected, order finished])
```

**Other paths**

- Nobody comes: mark "ไม่มารับ" with a note, then set a new date or cancel.
- Comes early and it is ready: hand it over as usual.

**Finished when**

- Pickup is "รับแล้ว".

### O-17 Manage customers

Know the customer and keep details right.

- **Who:** Owner, manager, sales
- **Starts from:** Customer list, or a name on an order
- **Pages:** [Customer list](./04-oms-ui-specification.md#customer-list), [Customer profile](./04-oms-ui-specification.md#customer-profile), [Create order](./04-oms-ui-specification.md#create-order), [Order details](./04-oms-ui-specification.md#order-details)
- **Screens:** [W-10](./11-ui-wireflows.md#w-10-create-an-order), [W-15](./11-ui-wireflows.md#w-15-customers-and-discounts)

```mermaid
flowchart TD
A([Customer list]) --> B[Search by phone or name]
B --> C{Found?}
C -->|No| D[Add customer]
D --> E{Phone already used?}
E -->|Yes| F[Use that customer] --> G
E -->|No| G[Profile]
C -->|Yes| G
G --> H{What?}
H -->|Details, allergy note| I[Edit, save] --> J([Updated])
H -->|Past order| K([Order details])
H -->|New order| L([Create order, filled in])
```

**Other paths**

- Allergy notes show on every new order and kitchen card.
- Guests have no profile until staff add them.

**Finished when**

- Details are right, or a new order has started.

### O-18 Run a discount

Offer a price cut for a period.

- **Who:** Owner, manager
- **Starts from:** Discount list
- **Pages:** [Discount list](./04-oms-ui-specification.md#discount-list), [Create or edit discount](./04-oms-ui-specification.md#create-or-edit-discount)
- **Screens:** [W-15](./11-ui-wireflows.md#w-15-customers-and-discounts)

```mermaid
flowchart TD
A([Discount list]) --> B[Create, or copy an old one]
B --> C[Type and amount]
C --> D[What it applies to]
D --> E[Dates, code, limits]
E --> F[Read the sentence preview]
F --> G{Overlaps another?}
G -->|Yes| H[Warning: which one wins] --> I[Save]
G -->|No| I
I --> J{Starts now?}
J -->|Yes| K([Running])
J -->|Later| L([Planned])
```

**Other paths**

- Needs to stop early: pause, and it can resume.
- Used discounts can't be deleted, so reports stay right.

**Finished when**

- The discount is running or planned.

### O-19 Manage staff and permissions

Give each person the right access.

- **Who:** Owner
- **Starts from:** Staff list
- **Pages:** [Staff list](./04-oms-ui-specification.md#staff-list), [Staff profile](./04-oms-ui-specification.md#staff-profile), [Roles and permissions](./04-oms-ui-specification.md#roles-and-permissions)
- **Screens:** [W-16](./11-ui-wireflows.md#w-16-staff-reports-and-settings)

```mermaid
flowchart TD
A([Staff list]) --> B{What?}
B -->|New person| C[Invite: email and role] --> D([Waiting])
D -->|Accepts| E([Active])
B -->|Change role| F[See gains and losses] --> G[Confirm] --> H([Changed])
B -->|Person leaves| I[Switch off access]
I --> J{Open jobs?}
J -->|Yes| K[Hand them over] --> L([No access])
J -->|No| L
B -->|Change a role itself| M[Edit permissions] --> N[Confirm how many people] --> H
```

**Other paths**

- The last owner can't be removed or changed.
- Invite expired: send again.

**Finished when**

- Access matches the job.

### O-20 Read a report

Answer a question about the business.

- **Who:** Owner, manager
- **Starts from:** Reports, or a dashboard figure
- **Pages:** [Sales report](./04-oms-ui-specification.md#sales-report), [Order report](./04-oms-ui-specification.md#order-report), [Inventory report](./04-oms-ui-specification.md#inventory-report), [Production report](./04-oms-ui-specification.md#production-report), [Order list](./04-oms-ui-specification.md#order-list), [Stock movements](./04-oms-ui-specification.md#stock-movements)
- **Screens:** [W-16](./11-ui-wireflows.md#w-16-staff-reports-and-settings)

```mermaid
flowchart TD
A([Choose a report]) --> B[Choose dates]
B --> C{Any data?}
C -->|No| D[Wider range] --> B
C -->|Yes| E[Compare with before]
E --> F{Needs detail?}
F -->|Yes| G([The list behind a row])
F -->|Take it away| H([Downloaded table])
F -->|No| I([Question answered])
```

**Other paths**

- One chart fails: the others still work.
- Coming back from a list keeps the dates.

**Finished when**

- The answer is on screen, in a list, or in a file.

### O-21 Change shop settings

Change rules customers see.

- **Who:** Owner, manager
- **Starts from:** Settings
- **Pages:** [Store profile](./04-oms-ui-specification.md#store-profile), [General settings](./04-oms-ui-specification.md#general-settings), [Display preferences](./04-oms-ui-specification.md#display-preferences)
- **Screens:** [W-16](./11-ui-wireflows.md#w-16-staff-reports-and-settings)

```mermaid
flowchart TD
A([Settings]) --> B{Which?}
B -->|Shop details, hours| C[Store profile]
B -->|Lead time, slots, areas| D[General settings]
B -->|My screen| E[Display preferences] --> F([Applied at once])
C --> G[Save]
D --> G
G --> H{Affects booked orders?}
H -->|Yes| I[List them; they keep their times] --> J([Saved])
H -->|No| J
```

**Other paths**

- A slot with bookings can be closed to new orders, but not removed.

**Finished when**

- The shop shows the new rule.
