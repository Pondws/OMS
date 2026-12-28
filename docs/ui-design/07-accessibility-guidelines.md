# Accessibility guidelines

**Status:** proposed, Stage 6. Target: WCAG 2.2 AA.

Meeting the target still needs testing on real screens. These rules are what to build and test against.

## Color and contrast

- Text 4.5:1, large text 3:1, control edges and focus 3:1. Approved pairs are in the matrix in [02-design-tokens.md](./02-design-tokens.md#contrast-matrix).
- On a pastel, use `foreground`, `muted-foreground-strong` or `link` only. `primary` as text fails on all four.
- A full-strength pastel needs a white card under any input, because the `input` edge falls to 2.3:1 on pink.
- Never use color alone. Status has an icon and word, selection has a check mark, errors have an icon and text, swatches have names, charts have labels.

## Keyboard

| Component | Keys |
|---|---|
| `ProductOptionGroup`, one answer | Tab enters, arrows move and select |
| `ProductOptionGroup`, several | Tab to each, Space toggles |
| `DataTable` row | Tab to the row, Enter or Space opens (works today) |
| Dialog, sheet, menu | Focus moves in, Escape closes, focus returns to the trigger |
| `SortableList`, `ImageUpload` | Space picks up, arrows move, Space drops; move buttons do the same |
| `ProductionBoard` | Each card has a stage menu |
| `Calendar` | Arrows by day, Page Up and Page Down by month |

Add a "ข้ามไปเนื้อหาหลัก" link as the first stop on every page.

## Focus

The outline is 2px of `ring` with a 2px gap, and appears for keyboard use.

- Replace the 50% halo in current components. With the new primary it would reach only 2.2:1.
- Sticky bars must not cover the focused item. Keep the clearance described in [06-responsive-guidelines.md](./06-responsive-guidelines.md).
- When a builder step changes, move focus to the new question's heading.

## Structure

- Declare the page language as Thai, and mark English passages as English.
- One `h1` per page, from `PageHeader`. Card titles are `h2`. `CardBody` uses `h4` today, which skips levels.
- Mark the header, navigation, main content, side content and footer as regions. Give each navigation a name.
- Links go somewhere, buttons do something. Pagination uses empty links today; they should be buttons, or real page links in the storefront.
- Give each page its own `<title>`.

## Forms

- Every field has a visible label. A placeholder is an example, never the label.
- Tie help and errors to their field so they are read together. `Input` shows its error today without tying them together.
- Say what to do: "กรอกเบอร์โทรให้ครบ เช่น 081 234 5678", not "ข้อมูลไม่ถูกต้อง".
- On submit, focus the first error. Long forms also list the errors at the top, with links.
- Let the browser fill in name, phone, email and address.
- Don't ask twice for something already given.
- Passwords accept paste and password managers.

## Size

- 44px for storefront and touch controls.
- 32px for OMS controls with a mouse, and never under 24px. The `xs` button is exactly 24px, so keep it out of touch layouts.

## Messages that change

| Change | How to announce it |
|---|---|
| Price recalculated | Politely, after typing stops |
| Item added to cart | Politely, in a toast; focus stays put |
| Filter results | "พบ 24 รายการ", polite |
| Payment failed | At once, as an alert |
| Loading | The region is announced as busy; skeletons are hidden from screen readers |

Toasts never hold the only copy of an error or an action someone needs later. "เลิกทำ" also stays available from the record.

## Images

- Product photos describe the cake: "เค้กส้มยูซุหน้าครีมสด ตกแต่งส้มฝาน".
- Decorative drawings are hidden from screen readers. `CakePreview` has a text version of the choices.
- Reference photos from customers read "รูปตัวอย่างจากลูกค้า 1 จาก 3".

## Motion

All movement stops when the visitor asks for reduced motion. Nothing plays by itself, so the home page has no moving carousel.

## Existing code to fix

| Where | Fix |
|---|---|
| `app/layout.tsx` | Declare Thai as the page language |
| `ui/input.tsx` | Tie the error to the field; darker placeholder |
| `ImageUpload` | Labels such as "Remove image" are in English; make them props |
| `DataTable` | Loading is only dimmed; add skeletons and a status message |
| `CardBody` | Heading level |
| `ui/button.tsx` and other primitives | Solid focus ring; hover that darkens |

## Test before release

1. Keyboard only, through order details, builder and checkout.
2. VoiceOver on an iPhone and NVDA on Windows, in Thai.
3. 200% zoom and 320px wide.
4. An automated check such as axe on each layout pattern.
5. Grayscale, to find anything that relies on color.
