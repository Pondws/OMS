# Cake Shop UI system

The starting point for design and frontend work on the storefront and the OMS.

**Status:** design complete, awaiting approval. Implementation has not started.
**Covers:** interface design and frontend components only. No backend, database, API, sign in or payment logic.

## In one minute

- **Look:** mostly white, clear type, one pastel at a time.
- **Pastels mark product categories.** Pink is Fixed Cake, yellow is Custom Cake, peach is Set / Gift Set, sage is Bakery / Other. They never mean status.
- **Status is always tint, icon and word,** using the semantic colors.
- **One set of components, two sizes.** Compact in the OMS, thumb-sized in the storefront and on touch screens.
- **Thai first.** IBM Plex Sans Thai with Inter, and line heights that fit Thai marks.
- **Build on what exists:** Next.js, Tailwind CSS v4, shadcn/ui on Base UI.

## Documents

| File | Read it when |
|---|---|
| [01-brand-guidelines.md](./01-brand-guidelines.md) | Choosing colors, photos or words |
| [02-design-tokens.md](./02-design-tokens.md) | Looking up any color, size, space or state |
| [03-component-system.md](./03-component-system.md) | Building or using a component |
| [04-oms-ui-specification.md](./04-oms-ui-specification.md) | Building an OMS page |
| [05-ecommerce-ui-specification.md](./05-ecommerce-ui-specification.md) | Building a storefront page |
| [06-responsive-guidelines.md](./06-responsive-guidelines.md) | Adapting to phone and tablet |
| [07-accessibility-guidelines.md](./07-accessibility-guidelines.md) | Building or testing anything interactive |
| [08-frontend-architecture.md](./08-frontend-architecture.md) | Deciding where a file goes |
| [09-page-inventory.md](./09-page-inventory.md) | Planning what to build next |
| [10-user-flows.md](./10-user-flows.md) | Understanding what people are trying to do |
| [11-ui-wireflows.md](./11-ui-wireflows.md) | Seeing which screen follows which control |
| [12-interaction-specifications.md](./12-interaction-specifications.md) | Finding out exactly what a control does |
| [13-navigation-map.md](./13-navigation-map.md) | Linking pages, back behavior and access |
| [oms/00-overview.md](./oms/00-overview.md) | **Anything about the OMS.** 36 files and 156 screens |
| [COMPONENT-INVENTORY.md](./COMPONENT-INVENTORY.md) | Checking whether a component exists |
| [DESIGN-DECISIONS.md](./DESIGN-DECISIONS.md) | Asking why, or what is still open |

For the OMS, the `oms` folder wins over everything here except 01 and 02. For the rest: 02 wins on values, 03 wins on components, 04 and 05 win on layout, 12 wins on behavior, 13 wins on links.

## Twelve rules

1. Refer to tokens, never to a hex value or a stock color.
2. Check COMPONENT-INVENTORY before making a component.
3. One solid primary button per view.
4. Text on a pastel is `foreground`, `muted-foreground-strong` or `link`.
5. Status needs an icon and a word. Selection needs a check mark.
6. Only `PriceDisplay` formats money.
7. Every list has loading, empty, no match and error states.
8. Every dragged thing can also be moved with a button or menu.
9. Every table with a status has a phone card.
10. Thai text always keeps the line heights in 02.
11. Every control does what 12 says. A new control gets a row there first.
12. Offer undo where an action can be reversed; confirm only where it can't.

## Checklist for each page, once building is approved

- [ ] Matches its entry in 04 or 05, or the entry was updated
- [ ] Works at 320, 768 and 1280px
- [ ] Works by keyboard, with focus always visible
- [ ] Every control matches its row in 12
- [ ] Shows loading, empty and error
- [ ] Uses Thai copy that says what to do next
- [ ] Adds no new color, size or duplicate component

## Suggested build order after approval

```mermaid
flowchart LR
  T[Tokens and fonts] --> P[Primitive fixes] --> S[Shared components]
  S --> O[OMS orders and products] --> W[Storefront: buy a cake] --> K[Production and delivery] --> X[Sets, custom builder, reports]
```

Page by page priorities are in [09-page-inventory.md](./09-page-inventory.md).
