# Notifications

Only things someone can act on. Each one opens the place where the action is.

| Page | Screens | Address |
|---|---|---|
| [Notification center](#notification-center) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Notifications) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Notifications-m) | /notifications |
| [Notification preferences](#notification-preferences) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetNoti) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetNoti-m) | /settings/notifications |

## Notification center

Catch up and clear what is done.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Notifications) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Notifications-m)
- **Address:** /notifications
- **Who:** Everyone; each role sees its own areas
- **Controls:** [Notifications](./20-interaction-specifications.md#notifications)

### Layout

| Region | Content |
|---|---|
| Header | Unread count, all or unread, อ่านทั้งหมด, ตั้งค่า |
| Categories | ทั้งหมด, ออเดอร์ใหม่, การชำระเงิน, การผลิต, สต็อก, จัดส่ง, ระบบ |
| List | Grouped by day. Icon, title, one line of detail, time. Unread has a dot and bold title |
| Details | Full message, when and why it was sent, the action, mark as unread |

### Rules

- Opening a notification marks it read. Opening the bell does not: seeing a list is not the same as dealing with it.
- Repeats about the same thing become one, with a count.
- The list keeps 90 days.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Empty:** “อ่านครบแล้ว”

### Tablet and phone

- **768 to 1023px:** Details move under the selected item.
- **Below 768px:** Categories are chips. Details are a page of their own.

## Notification preferences

Choose what arrives where.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetNoti) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-SetNoti-m)
- **Address:** /settings/notifications
- **Who:** Everyone, for themselves
- **Controls:** [Notifications](./20-interaction-specifications.md#notifications)

### Layout

| Region | Content |
|---|---|
| Table | Six categories against in-app, email and LINE |
| Quiet hours | No LINE messages outside working hours, except late jobs |

### Rules

- In-app is always on for failed deliveries and late jobs.

### Tablet and phone

- **768 to 1023px:** Same table.
- **Below 768px:** One card per category.
