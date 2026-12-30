# Design tokens

**Status:** proposed. This file is the only source of values. Names match shadcn/ui where an equivalent exists, so they map to the project's existing theme without a second vocabulary.

This is a specification, not a stylesheet. Nothing has been added to the project.

## How tokens are organized

| Layer | What it is | Example | Who uses it |
|---|---|---|---|
| Palette | A raw brand value | `brand-pink` is `#F4C2CE` | Only roles and category fills |
| Role | What a color is for | `primary` is `#A94360` | Components |
| Component | A role applied to one part | Button fill is `primary` | [03-component-system.md](./03-component-system.md) |

Components refer to roles, never to a hex value.

## Color

### Brand

| Token | Value | Soft token | Soft value | Means |
|---|---|---|---|---|
| `brand-pink` | `#F4C2CE` | `brand-pink-soft` | `#FCF0F3` | Fixed Cake |
| `brand-yellow` | `#F8E39A` | `brand-yellow-soft` | `#FDF8E4` | Custom Cake |
| `brand-peach` | `#F6C6A9` | `brand-peach-soft` | `#FDF1EA` | Product Set / Gift Set |
| `brand-sage` | `#C5DEB9` | `brand-sage-soft` | `#F1F7EE` | Bakery / Other |

Fills only. Soft versions are for large areas and quiet backgrounds.

### Surface

| Token | Value | Use |
|---|---|---|
| `background` | `#FFFFFF` | Page |
| `card` | `#FFFFFF` | Cards |
| `popover` | `#FFFFFF` | Menus, dialogs, sheets |
| `surface` | `#FFFDFB` | OMS sidebar, quiet bands |
| `muted` | `#F3F3F0` | Table heads, disabled fills, skeletons |

### Text

| Token | Value | Use |
|---|---|---|
| `foreground` | `#30343B` | Headings, body |
| `muted-foreground` | `#74747A` | Supporting text, placeholders and help on white and surface |
| `muted-foreground-strong` | `#58585F` | Supporting text on muted, selected and pastel grounds |
| `link` | `#8F3650` | Links |
| `primary-foreground` | `#FFFFFF` | Text on solid color |

### Interactive

| Token | Value | Use |
|---|---|---|
| `primary` | `#A94360` | The main action |
| `primary-hover` | `#8F3650` | Main action, hover |
| `primary-active` | `#762B41` | Main action, pressed |
| `secondary` | `#F3F3F0` | Quiet solid button |
| `accent` | `#F3F3F0` | Hover on rows, menus and ghost buttons |
| `selected` | `#FCF0F3` | Selected fill |
| `selected-border` | `#A94360` | Selected edge |
| `ring` | `#A94360` | Focus outline |

### Border

| Token | Value | Contrast on white | Use |
|---|---|---|---|
| `border` | `#EAE8E4` | 1.22:1 | Cards, dividers, table lines |
| `input` | `#8A8780` | 3.58:1 | Inputs, checkboxes, option cards, outline buttons |

### Semantic

| Tone | Text or solid token | Value | Tint token | Tint value | Text on tint |
|---|---|---|---|---|---|
| Success | `success` | `#116B32` | `success-soft` | `#BDF0CB` | 5.20:1 |
| Warning | `warning` | `#7A4A00` | `warning-soft` | `#FFDF8A` | 5.76:1 |
| Error | `destructive` | `#A63D3D` | `destructive-soft` | `#FFD4D4` | 4.65:1 |
| Info | `info` | `#1D4FA3` | `info-soft` | `#CBDFFF` | 5.76:1 |
| Neutral | `muted-foreground-strong` | `#58585F` | `muted` | `#F3F3F0` | 6.35:1 |

White text is used on the solid version of each tone. Error is the exception: it is close to primary, so destructive buttons stay on the soft ground with an icon and a verb, see D-O02.

### Sidebar

| Token | Value |
|---|---|
| `sidebar` | `#FFFDFB` |
| `sidebar-foreground` | `#30343B` |
| `sidebar-accent` | `#FCF0F3`, the current item |
| `sidebar-accent-foreground` | `#8F3650` |
| `sidebar-border` | `#EAE8E4` |

### Charts

| Token | Value |
|---|---|
| `chart-1` | `#A94360` |
| `chart-2` | `#BF7F14` |
| `chart-3` | `#3F6FB5` |
| `chart-4` | `#3F8F5B` |
| `chart-5` | `#8E6BBF` |

Use them in this order and label series directly. A sixth series becomes "Other". A chart of one measure uses `chart-1` alone.

### Contrast matrix

Text needs 4.5:1. **Bold** fails.

| Text | White | Surface | Muted | Pink | Yellow | Peach | Sage |
|---|---|---|---|---|---|---|---|
| Foreground `#30343B` | 12.50 | 12.32 | 11.24 | 8.01 | 9.79 | 8.08 | 8.64 |
| Strong secondary `#58585F` | 7.06 | 6.95 | 6.35 | 4.52 | 5.53 | 4.56 | 4.88 |
| Secondary `#74747A` | 4.64 | 4.58 | **4.18** | **2.98** | **3.64** | **3.00** | **3.21** |
| Link `#8F3650` | 7.47 | 7.36 | 6.72 | 4.79 | 5.85 | 4.83 | 5.17 |
| Primary `#A94360` | 5.74 | 5.66 | 5.16 | **3.68** | **4.49** | **3.71** | **3.97** |

White text on `primary` is 5.74:1, on `primary-hover` 7.47:1 and on `primary-active` 9.58:1.

## Typography

| Token | Value |
|---|---|
| Latin and numbers | Inter |
| Thai | IBM Plex Sans Thai |
| Order | Inter first, then IBM Plex Sans Thai, then the system font |
| Weights | 400 regular, 500 medium, 600 semibold, 700 only for a large price or figure |
| Letter spacing | 0 at every size. Thai must never be spaced out |

### Scale

| Size token | Size | Line height | Ratio |
|---|---|---|---|
| `xs` | 13px | 20px | 1.54 |
| `sm` | 14px | 22px | 1.57 |
| `base` | 16px | 26px | 1.63 |
| `lg` | 18px | 28px | 1.56 |
| `xl` | 20px | 30px | 1.50 |
| `2xl` | 24px | 34px | 1.42 |
| `3xl` | 30px | 42px | 1.40 |
| `4xl` | 36px | 50px | 1.39 |
| `5xl` | 48px | 64px | 1.33 |

Thai stacks vowels and tone marks above and below the letter, so no text goes under 1.33.

### Roles

Size and line height in px. Storefront roles grow on desktop.

| Role | Storefront, phone and tablet | Storefront, desktop | OMS | Weight | Color |
|---|---|---|---|---|---|
| Display | 36/50 | 48/64 | Not used | 600 | `foreground` |
| Page heading | 24/34 | 30/42 | 24/34 | 600 | `foreground` |
| Section heading | 20/30 | 24/34 | 18/28 | 600 | `foreground` |
| Card heading | 16/26 | 18/28 | 16/26 | 600 | `foreground` |
| Body | 16/26 | 16/26 | 14/22 | 400 | `foreground` |
| Label | 14/22 | 14/22 | 14/22 | 500 | `foreground` |
| Helper text | 14/22 | 14/22 | 13/20 | 400 | `muted-foreground` |
| Caption | 13/20 | 13/20 | 13/20 | 400 | `muted-foreground` |

Inputs use 16px text on phones in both apps, so iOS doesn't zoom in. Body text stays under about 70 characters a line.

## Spacing

A 4px base.

| Step | Value | OMS use | Storefront use |
|---|---|---|---|
| 1 | 4px | Icon to text | Icon to text |
| 2 | 8px | Between controls | Between chips |
| 3 | 12px | Inside small cards | Between controls |
| 4 | 16px | Between fields, card padding on phones | Card padding, grid gap on phones |
| 6 | 24px | Card padding, between cards | Grid gap, between fields and groups |
| 8 | 32px | Between page areas | Between groups |
| 12 | 48px | Not used | Between sections on phones |
| 20 | 80px | Not used | Between sections on desktop |

Things that belong together sit closer than things that don't: the gap inside a group is at most half the gap around it.

## Layout

### Breakpoints

| Name | From | To | Columns | Gap | OMS gutter | Storefront gutter |
|---|---|---|---|---|---|---|
| Phone | 320px | 767px | 4 | 16px | 16px | 16px |
| Tablet | 768px | 1023px | 8 | 24px | 24px | 24px |
| Desktop | 1024px | and up | 12 | 24px | 24px | 32px |

From 1280px a page may add one more column. It must not be needed.

### Sizes

| Token | Value |
|---|---|
| Storefront page width | 1280px at most |
| OMS page width | 1600px at most |
| Form or reading column | 720px at most |
| OMS top bar | 56px |
| Storefront header | 64px; 72px on desktop |
| Sidebar, open | 240px |
| Sidebar, icons | 60px |
| Sidebar, phone drawer | 288px |
| Filter column | 240px |
| Side sheet | 448px; full width on phones |

The open and icon sidebar sizes follow [oms/02-app-shell.md](./oms/02-app-shell.md#sidebar).

### Grids

| Content | Phone | Tablet | Desktop |
|---|---|---|---|
| Storefront products | 2, or 1 under 360px | 3 | 4, or 3 beside filters |
| OMS key figures | 2 | 2 | 4 |
| OMS form | 1 | 2 | 2 and a side column |
| OMS detail page | 1 | 1, with paired cards | 8 and 4 |

## Shape

| Token | Value | Use |
|---|---|---|
| Radius `sm` | 6px | Badges, OMS controls |
| Radius `md` | 8px | Menu items, thumbnails |
| Radius `lg` | 10px | Cards, storefront controls |
| Radius `xl` | 14px | Dialogs, top of bottom sheets |
| Radius `2xl` | 18px | Large storefront image panels |
| Radius `full` | Round | Avatars, chips, swatches, counts |
| Border width | 1px; 2px when selected | |

A shape inside another uses a smaller radius than its container.

## Shadow

Shadow color is `#30343B` at the opacity shown.

| Token | Down | Blur | Opacity | Use |
|---|---|---|---|---|
| `xs` | 1px | 2px | 5% | Switch handle |
| `sm` | 1px | 3px | 8% | Product card on hover |
| `md` | 4px | 12px | 8% | Menus, popovers, sticky bars |
| `lg` | 12px | 32px | 12% | Dialogs, sheets |

A resting card has a border and no shadow.

## Density

| Control | OMS with a mouse | Storefront, and any touch screen |
|---|---|---|
| Small | 28px | 36px |
| Default | 36px | 44px |
| Large | 40px | 48px |
| Corner | 6px | 10px in the storefront, 6px in the OMS |

Size follows the pointer, not the screen width. A kitchen tablet gets the large controls.

## Interaction states

| State | Treatment |
|---|---|
| Hover | Solid buttons darken to `primary-hover`. Rows, menus and ghost buttons fill with `accent`. Product cards gain the `sm` shadow. Nothing moves |
| Focus | 2px `ring` outline with a 2px gap, for keyboard use. At least 3.68:1 on every surface |
| Active | `primary-active` |
| Selected | `selected` fill, 2px `selected-border` **and** a check mark |
| Disabled | 50% opacity, with the reason nearby when it isn't obvious |
| Loading | Buttons keep their width and show a spinner. Content shows skeletons |
| Error | `destructive` | `#A63D3D` | `destructive-soft` | `#FFD4D4` | 4.65:1 |

## Motion

| Use | Time | Feel |
|---|---|---|
| Color and shadow | 150ms | Ease out |
| Menu, popover | 150ms | Fade |
| Dialog, sheet, sidebar | 200ms in, 150ms out | Slide and fade |
| Undo message | 5 seconds on screen | |

All movement stops when the visitor asks for reduced motion.

## Visual implementation guidelines

For whoever builds this after approval.

| Do | Don't |
|---|---|
| Use one full-strength pastel per section | Put all four side by side, except in the category tiles |
| Put a white card under form fields on a pastel | Place inputs directly on a pastel |
| Let a hover make solid buttons darker | Lighten them, as today. White text would fall to 3.9:1 |
| Use a solid focus outline | Use a half transparent halo, as today. It would be 2.2:1 |
| Use the semantic tints for status | Use stock greens, ambers and reds, as the inventory pages do today |
| Show a price in `foreground` at weight 600 | Show prices in `primary`; that color means "press me" |
| Separate areas with space first, then a line | Put boxes inside boxes |
| Keep one solid button per view | Give every card a solid button |

### What will need changing in the current app

| Part | Today | Target |
|---|---|---|
| Primary | Blue `#1669E6` | `primary` |
| Font | Noto Sans Thai | Inter and IBM Plex Sans Thai |
| Smallest text | 12px | 13px |
| Placeholder | Faded text color, about 2.8:1 | `muted-foreground` |
| Input edge | Same pale gray as dividers | `input` |
| Dark theme | Defined but can't be switched on | Left out for now, see D-10 |
