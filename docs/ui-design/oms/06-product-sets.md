# Product sets and gift sets

Several products sold at one price. A set is either fixed, or lets the customer change parts of it.

| Page | Screens | Address |
|---|---|---|
| [Set list](#set-list) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Sets) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Sets-m) | /sets |
| [Create or edit set](#create-or-edit-set) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetForm-m) | /sets/new, /sets/set-bdy |
| [Set preview](#set-preview) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPreview) | Panel over the set form |

## Set list

Compare sets by what is inside, price and sales.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Sets) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Sets-m)
- **Address:** /sets
- **Who:** Admin, Manager. Staff can view
- **Controls:** [Product sets](./20-interaction-specifications.md#product-sets)

### Layout

| Region | Content |
|---|---|
| Header | Number of sets, sets sold in 30 days, สร้างเซ็ต |
| Filters | Search, fixed or customizable, status, sort by best selling |
| Cards | Drawing of the contents, name, status, contents, fixed or customizable, price, price if bought separately, number sold |

### Rules

- Cards and not a table: the contents are what people recognize a set by.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “ยังไม่มีเซ็ต” with a one line explanation of fixed and customizable sets

### Tablet and phone

- **768 to 1023px:** Two cards per row.
- **Below 768px:** One card per row, picture on the left.

## Create or edit set

Build a set and see at once whether the price makes sense.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetForm) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetForm-m)
- **Address:** /sets/new, /sets/set-bdy
- **Who:** Admin, Manager
- **Controls:** [Product sets](./20-interaction-specifications.md#product-sets)

### Layout

| Region | Content |
|---|---|
| Set details | Name, fixed or customizable, description |
| Included products | Order, quantity and behavior of each: คงที่, เปลี่ยนได้, ปรับแต่งได้ |
| Swappable item | Alternatives with added price. An alternative can be marked อัปเกรด |
| Customizable item | Which of the product's own questions the customer may answer. The rest stay locked |
| Optional products | Extras offered with the set, each with a price |
| Side column | Price, price if bought separately, saving, highest price after upgrades, image, availability, days in advance |

### Rules

- Fixed sets hide the behavior switch, alternatives and questions.
- The set can be sold only while every fixed item can be. A swappable item that runs out is replaced by its first available alternative, and the customer is told.
- Days in advance can't be lower than the slowest item in the set.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** Price above the separate price: a warning, not a block

### Tablet and phone

- **768 to 1023px:** Side column moves below.
- **Below 768px:** One column. Order changes with buttons as well as dragging.

## Set preview

Try the set as a customer and as order staff would see it.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetPreview)
- **Address:** Panel over the set form
- **Who:** Admin, Manager
- **Controls:** [Product sets](./20-interaction-specifications.md#product-sets)

### Layout

| Region | Content |
|---|---|
| Panel | The same choices as ConfigureSet, marked as a preview |

### Rules

- Uses what is on screen, including changes not saved yet. Never creates an order.

### Tablet and phone

- **768 to 1023px:** Panel takes 70% of the width.
- **Below 768px:** Full screen.
