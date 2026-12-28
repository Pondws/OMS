# App shell

The frame around every page. Screens: [Desktop](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main), [Tablet](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main-t), [Phone](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Main-m), [Phone menu](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Menu-m), [Search](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-Search), [Notifications](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-NotiPop), [User menu](https://claude.ai/artifact/U9Zm5Bh3WBoeCzMGCSApVK#artboard-UserMenu).

Controls: [App shell](./20-interaction-specifications.md#app-shell).

```text
+-----------+------------------------------------------------+
| Logo      | Breadcrumb            Search    Bell   Avatar  |  56px
|           +------------------------------------------------+
| Groups    | Title  status                 Actions  Primary |
| of links  | One line of context                            |
|           | Tabs                                           |
|           | Filters                                        |
|           | Chips                                  Results |
|           |                                                |
|           | Content                                        |
| Settings  |                                                |
| Profile   | Range shown                        Page 1 2 3  |
+-----------+------------------------------------------------+
   240px                     the rest, 24px inside
```

## Sidebar

- Surface color with a border, so it stays quiet beside white content.
- Logo and shop name on top, five groups of links, then settings and the person's name and role at the bottom.
- The current item has a pale pink ground, rose icon and text. Inside a record, its module stays current.
- Collapsed it is 60px wide with icons; labels become tooltips and counts small badges. The choice is remembered on the device.
- It scrolls on its own when the window is short; logo and profile stay in place.

## Topbar

- 56px high, stays while scrolling.
- Breadcrumb on the left. Search shows its shortcut, Ctrl or Cmd + K.
- The bell shows how many are unread, up to 9+.
- The user menu holds profile, display, notification settings and sign out. Shop settings are in the sidebar, because they affect everyone.

## Page header

- One title, the status beside it, and one line of context that adds something, such as how the list is sorted.
- One solid button at most, always on the right. Others are outlined; from the fourth on they go into อื่น ๆ.
- Where the day matters, a day switch replaces a date filter.

## Filters, content, pages

- Filters sit between tabs and content. Active ones repeat as chips with the number of results.
- Selecting rows replaces the filter row with the bulk bar, so the table doesn't jump.
- Forms put fields on the left and the effect (price, preview, what is missing) on the right.
- Page numbers are at the end of tables. Boards and calendars have none.

## Who uses which layout

| Layout | Used by |
|---|---|
| Cards and charts | Dashboard, payment overview, production overview, reports |
| Filters and table | Orders, products, inventory, customers, staff, payment history, job list, delivery list |
| Board | Production |
| Calendar or time table | Production calendar, delivery |
| Cards | Sets, discounts |
| Two columns, record | Order, customer, payment, delivery, pickup, staff |
| Form with side column | Product, set, discount |
| List and editor | Option groups, templates, settings, notifications |
| Steps | Create order |

## Special cases

- **Offline:** a line under the topbar says “ไม่มีการเชื่อมต่อ”. Reading works; production steps and proof of delivery are kept and sent later; the rest waits.
- **Session ended:** a dialog asks to sign in again and keeps what was typed.
- **No access:** the shell stays, the content explains who can grant it.
- **Printing:** the shell is left out.
