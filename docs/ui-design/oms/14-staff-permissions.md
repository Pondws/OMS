# Staff and permissions

Who works here and what each can do. Access is shown as levels, not a wall of check boxes.

| Page | Screens | Address |
|---|---|---|
| [Staff list](#staff-list) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Staff) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Staff-m) | /staff |
| [Staff details](#staff-details) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-StaffDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-StaffDetail-m) | /staff/kanok |
| [Roles and permissions](#roles-and-permissions) | [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Roles) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Roles-m) | /staff/roles |

## Staff list

See who has access.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Staff) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Staff-m)
- **Address:** /staff
- **Who:** Admin. Manager can view
- **Controls:** [Staff and roles](./20-interaction-specifications.md#staff-and-roles)

### Layout

| Region | Content |
|---|---|
| Header | Number of people, pending invitations, เชิญพนักงาน |
| Tabs | พนักงาน, ตำแหน่งและสิทธิ์ |
| Filters | Search, role, team, status |
| Table | Name and email, role, team, last active, status |

### Data shown

| Data | Example | Note |
|---|---|---|
| Status | เปิดใช้งาน, รอตอบรับ, ปิดใช้งาน | – |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Your own account:** Not in the list
- **Empty:** “ยังไม่มีพนักงานคนอื่น” when you are the only one

### Tablet and phone

- **768 to 1023px:** Last active leaves the table.
- **Below 768px:** Cards.

## Staff details

Work, shifts and access of one person.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-StaffDetail) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-StaffDetail-m)
- **Address:** /staff/kanok
- **Who:** Admin. Manager can view; each person sees their own
- **Controls:** [Staff and roles](./20-interaction-specifications.md#staff-and-roles)

### Layout

| Region | Content |
|---|---|
| Main | Assigned jobs, next 7 days, results over 30 days |
| Side | Contact, and what this role can do in plain words |

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Deactivated:** Grey banner, history stays, เปิดใช้อีกครั้ง

### Tablet and phone

- **768 to 1023px:** One column.
- **Below 768px:** One column.

## Roles and permissions

Set what each role can see and do.

- **Screens:** [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Roles) · [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Roles-m)
- **Address:** /staff/roles
- **Who:** Admin. Manager can view
- **Controls:** [Staff and roles](./20-interaction-specifications.md#staff-and-roles)

### Layout

| Region | Content |
|---|---|
| Roles | แอดมิน (locked), ผู้จัดการ, พนักงาน, and custom roles such as ครัว |
| Permission groups | Sales, products, operations, business. One level per area |
| Special approvals | Accept over capacity, skip quality check, large stock corrections, see prices, see phone numbers, cancel after production starts |

### Data shown

| Data | Example | Note |
|---|---|---|
| Levels | ไม่เห็น, ดู, แก้ไข, จัดการ | Each includes the one before. แก้ไข adds and changes; จัดการ also deletes, refunds and approves |

### Rules

- An area at ไม่เห็น leaves the menu completely. An address opened directly explains that access is missing and who can grant it.
- There is always at least one active admin.
- Saving shows only what changes and how many people it affects.

### States

Besides the shared loading, error and disabled states in [22](./22-ui-states-accessibility.md):

- **Error:** Last admin can't be changed or deactivated

### Tablet and phone

- **768 to 1023px:** Two roles at a time.
- **Below 768px:** One role at a time, each area as a card.

## Dialogs

Screens: [StaffDialogs](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-StaffDialogs). Controls: [Staff and roles](./20-interaction-specifications.md#staff-and-roles).

- Invite staff: email, role with a plain description, team.
- Change role: what is gained and lost, and open jobs.
- Deactivate: sign out everywhere, hand jobs to someone else.
- Save permissions: list of changes.


## Starting access levels

| Area | แอดมิน | ผู้จัดการ | พนักงาน | ครัว (custom) |
|---|---|---|---|---|
| Orders | จัดการ | จัดการ | แก้ไข | ไม่เห็น |
| Payments | จัดการ | จัดการ | แก้ไข | ไม่เห็น |
| Customers | จัดการ | จัดการ | แก้ไข | ไม่เห็น |
| Discounts | จัดการ | จัดการ | ดู | ไม่เห็น |
| Products and sets | จัดการ | จัดการ | ดู | ดู |
| Custom cakes | จัดการ | จัดการ | ดู | ดู |
| Production | จัดการ | จัดการ | ดู | แก้ไข |
| Delivery and pickup | จัดการ | จัดการ | แก้ไข | ดู |
| Inventory | จัดการ | จัดการ | ดู | แก้ไข |
| Reports | จัดการ | จัดการ | ไม่เห็น | ไม่เห็น |
| Staff and permissions | จัดการ | ดู | ไม่เห็น | ไม่เห็น |
| Store settings | จัดการ | แก้ไข, except business, payment and tax | ไม่เห็น | ไม่เห็น |

Everyone can reach their own notification settings and general preferences. For payments, แก้ไข means recording money and checking slips; refunds need จัดการ.
