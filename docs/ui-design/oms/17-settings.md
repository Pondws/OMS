# Settings

Thirteen sections behind one menu. Each section says what it affects, and saves on its own.

| Page | Screens | Address |
|---|---|---|
| [Store profile](#store-profile) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetStore) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetStore-m) | /settings/store |
| [Business information](#business-information) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetBusiness) | /settings/business |
| [Store appearance](#store-appearance) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetAppearance) | /settings/appearance |
| [Order settings](#order-settings) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetOrders) | /settings/orders |
| [Product settings](#product-settings) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetProducts) | /settings/products |
| [Custom cake settings](#custom-cake-settings) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetCake) | /settings/custom-cakes |
| [Inventory settings](#inventory-settings) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetInventory) | /settings/inventory |
| [Production settings](#production-settings) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetProduction) | /settings/production |
| [Delivery settings](#delivery-settings) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetDelivery) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetDelivery-m) | /settings/delivery |
| [Payment settings](#payment-settings) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPayment) | /settings/payments |
| [Tax and invoice settings](#tax-and-invoice-settings) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetTax) | /settings/tax |
| [General preferences](#general-preferences) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPrefs) | /settings/preferences |

## Layout and saving

A menu of sections on the left, one section at a time on the right. บันทึก and ยกเลิก sit in the header and, on long sections, again at the end. Leaving with changes asks first. On tablet and phone the menu becomes tabs that scroll sideways, with the current section in view, and the buttons stay at the bottom.

Each section has the same states: skeleton while loading, problems listed on top after a failed save, and the toast “บันทึกแล้ว” on success. Someone without access sees which role can grant it.

## Notification settings

Specified with the notifications they control: [Notification preferences](./16-notifications.md#notification-preferences).

## Store profile

What customers see: name, logo, address, hours, holidays.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetStore) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetStore-m)
- **Address:** /settings/store
- **Who:** Admin, Manager
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Logo, name, phone, address. Opening hours by day. Holidays, which close the production and delivery calendars.

## Business information

Legal details for documents.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetBusiness)
- **Address:** /settings/business
- **Who:** Admin
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Registered name, tax number, registered address. Business email and LINE.

Values in square brackets on the board are for the shop to fill in.

## Store appearance

The shop's front page.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetAppearance)
- **Address:** /settings/appearance
- **Who:** Admin, Manager
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Headline, sub line, banner color from four brand pastels, live preview, which blocks show.

Buttons, text and status colors can't be changed, so the shop always stays readable.

## Order settings

Rules for confirming, cancelling and deposits.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetOrders)
- **Address:** /settings/orders
- **Who:** Admin, Manager
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Automatic confirmation after a deposit, automatic cancellation after 24 hours unpaid, how long customers can cancel. Deposit 50% from ฿500. Order number prefix and next number.

## Product settings

Defaults for new products.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetProducts)
- **Address:** /settings/products
- **Who:** Admin, Manager
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Days in advance by type, sold out behavior, allergens required before selling, occasion tags.

## Custom cake settings

Rules shared by every template.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetCake)
- **Address:** /settings/custom-cakes
- **Who:** Admin, Manager
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Message length by size, photo number and file size, note to customers, whether the price is final or confirmed by the shop.

## Inventory settings

Alerts and how stock is deducted.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetInventory)
- **Address:** /settings/inventory
- **Who:** Admin, Manager
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Expiry warning days, who is told, when stock is deducted, the difference that needs a second count, units.

## Production settings

Capacity, steps and checks.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetProduction)
- **Address:** /settings/production
- **Who:** Admin, Manager
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Jobs per day by weekday, who can go over, standard steps, quality checks, photo required.

## Delivery settings

Slots, areas and proof.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetDelivery) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetDelivery-m)
- **Address:** /settings/delivery
- **Who:** Admin, Manager
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Time slots with delivery and pickup limits, areas with fee and free delivery amount, proof required.

## Payment settings

Methods and accounts.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPayment)
- **Address:** /settings/payments
- **Who:** Admin
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** PromptPay, bank transfer, cash, card, other methods. Slip checking, QR expiry.

Other methods need a name, instructions, and whether proof is required.

Accounts and numbers are typed by the shop. Changing one asks for the password again and tells every admin.

## Tax and invoice settings

VAT and document numbers.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetTax)
- **Address:** /settings/tax
- **Who:** Admin
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** VAT registration, rate, prices with or without tax, receipt prefix and number, footer.

The design gives no rates. The shop's bookkeeper should confirm rates and document formats.

## General preferences

How the OMS looks for me.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPrefs)
- **Address:** /settings/preferences
- **Who:** Everyone, for themselves
- **Controls:** [Settings](./20-interaction-specifications.md#settings)

**Content:** Start page, rows per page, language, first day of the week, compact menu, reduced motion.

Saves at once. Everything else in settings saves with บันทึก.
