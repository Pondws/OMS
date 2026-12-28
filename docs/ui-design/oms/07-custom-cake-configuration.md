# Custom cake configuration

Cakes differ, so their questions must too. The shop builds each question once as an option group, then every cake template picks the groups it needs.

| Page | Screens | Address |
|---|---|---|
| [Option groups](#option-groups) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeOptions) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeOptions-m) | /custom-cakes/options |
| [Cake templates](#cake-templates) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeTemplate) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeTemplate-m) | /custom-cakes/templates |
| [Preview and price](#preview-and-price) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakePreview) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakePreview-m) | /custom-cakes/preview |

## Option groups

Create and maintain the questions and their answers.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeOptions) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeOptions-m)
- **Address:** /custom-cakes/options
- **Who:** Admin, Manager
- **Controls:** [Custom cake configuration](./20-interaction-specifications.md#custom-cake-configuration)

### Layout

| Region | Content |
|---|---|
| Group list | Display order, name, how it is chosen, number of answers, number of templates using it |
| Group settings | Name, description shown to customers, selection type, highest number, display style, required, on or off |
| Answers | Order, image, name, note, added price, available |

### Data shown

| Data | Example | Note |
|---|---|---|
| Selection types | เลือก 1, เลือก 1 สี, หลายอย่าง, พิมพ์ข้อความ, อัปโหลดรูป | – |
| Display styles | Pictures, cards, chips, color swatches | Colors always carry their name |
| Starting groups | Size, shape, flavor, filling, cream, cream color, decoration, toppings, cake message, add-ons, reference images | All can be renamed, turned off or joined by new ones |

### Rules

- An answer turned off stays visible to the customer, disabled, with the reason. Past orders keep it.
- Editing a group used by several templates always names them before saving: บันทึกทั้ง 3 แม่แบบ. Existing orders never change.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** A new group starts with one empty answer, and can't be used until it has one

### Tablet and phone

- **768 to 1023px:** List becomes a menu above the settings.
- **Below 768px:** List first, the chosen group below it. Choosing a group scrolls to its settings and moves focus there.

## Cake templates

Decide which questions each cake asks.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeTemplate) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeTemplate-m)
- **Address:** /custom-cakes/templates
- **Who:** Admin, Manager
- **Controls:** [Custom cake configuration](./20-interaction-specifications.md#custom-cake-configuration)

### Layout

| Region | Content |
|---|---|
| Templates | เค้กวันเกิด 9 groups, เค้กมินิมอล 6, เค้กพิมพ์รูป 5, เค้กงานแต่ง 2 ชั้น 11, each with its start price |
| Questions | In the order customers see them: answers offered, price range, required or optional, settings |
| Not used yet | Groups that can be added |
| Combinations not allowed | Pairs that don't work, with the reason customers see |
| Basics | Start price, days in advance |

### Rules

- A template can narrow a group: 4 of 9 decorations, and its own limit. It can't add answers the group doesn't have.
- Longest lead time wins: the template's days, or a chosen answer's, whichever is longer.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** A rule that would leave a required question without any answer can't be saved, and says which

### Tablet and phone

- **768 to 1023px:** Templates become tabs.
- **Below 768px:** Questions as cards with up and down buttons.

## Preview and price

Try a template as a customer would, and check the price and the kitchen summary.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakePreview) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakePreview-m)
- **Address:** /custom-cakes/preview
- **Who:** Admin, Manager
- **Controls:** [Custom cake configuration](./20-interaction-specifications.md#custom-cake-configuration)

### Layout

| Region | Content |
|---|---|
| Left | The customer's view with every question |
| Right | Drawn preview, price line by line, summary as the kitchen sees it |

### Rules

- The drawing follows size, shape, color and decoration. It always says that it is a drawing and not the finished cake.
- Nothing is saved and no order is created.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** Answers that break a rule are disabled with the reason

### Tablet and phone

- **768 to 1023px:** Price and kitchen summary move below the questions.
- **Below 768px:** One column: questions, then price, then the kitchen summary.

## Dialogs

Screens: [CakeDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-CakeDialogs). Controls: [Custom cake configuration](./20-interaction-specifications.md#custom-cake-configuration).

- Edit an answer: image, name, description, added price, extra days, available.
- Change several templates: names them.
- Question settings in one template: answers offered, required, highest number.
- Add a rule: when this is chosen, that can't be, and why.
