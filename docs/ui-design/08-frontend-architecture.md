# Frontend architecture

**Status:** proposed. A plan for where interface code would live after approval. No folder, file or setting has been created or changed.

## Recommended structure

```text
oms/
├─ apps/
│  ├─ admin/                    exists
│  │  └─ src/
│  │     ├─ app/
│  │     │  ├─ (auth)/login/
│  │     │  └─ (protected)/      order/ product/ production/ …
│  │     ├─ components/
│  │     │  ├─ layout/           AppSidebar, AppTopBar, AuthGuard
│  │     │  └─ shared/           StatCard, ChartCard, CustomerInfoCard
│  │     ├─ features/
│  │     │  dashboard/ orders/ products/ product-sets/ customers/
│  │     │  inventory/ production/ delivery/ discounts/ staff/
│  │     │  reports/ settings/
│  │     ├─ apis/ consts/ hooks/ lib/ types/ utils/    as today
│  ├─ storefront/               new
│  │  └─ src/
│  │     ├─ app/
│  │     │  ├─ (shop)/           home, products, custom-cake, sets, cart
│  │     │  ├─ (checkout)/       short header
│  │     │  └─ (account)/        account pages
│  │     ├─ components/layout/   StoreHeader, StoreFooter, AccountNav
│  │     └─ features/
│  │        catalog/ custom-cake/ cart/ checkout/ account/
│  └─ api/                      exists, not touched
└─ packages/
   └─ ui/                       new
      └─ src/
         ├─ styles/              tokens from 02-design-tokens.md
         ├─ ui/                  shadcn primitives
         ├─ shared/
         ├─ product/ order/ fulfillment/
         └─ lib/utils.ts         cn
```

The brief sketches one `src/` for both. Your repository already splits by app, so this keeps that split and puts the common parts in `packages/ui`. If you choose one app instead, use `app/(admin)` and `app/(store)` with the same feature folders; nothing else in these documents changes.

## Who owns what

| Folder | Owns | Must not contain |
|---|---|---|
| `packages/ui/src/ui` | shadcn primitives | Cake shop words, feature logic |
| `packages/ui/src/shared` | Patterns for any feature | Product or order types |
| `packages/ui/src/{product,order,fulfillment}` | Business components that **both** apps use | Requests, routing, app state |
| `features/<name>` | One area: its components, columns, schema, constants, hooks | Another feature's internals |
| `components/layout` | The frame around pages | Page content |
| `components/shared` (admin) | Business components three or more admin features use | Requests |
| `app/` | Routes, metadata, choosing the feature to show | Markup beyond a few lines |

## Import boundaries

```mermaid
flowchart TD
  app --> features
  app --> layout[components/layout]
  features --> ash[components/shared]
  ash --> pkg
  features --> pkg["@cake/ui"]
  layout --> pkg
  features --> base[hooks, lib, types]
  layout --> base
```

1. Imports go down only. `packages/ui` never imports from an app.
2. A feature uses another feature only through its `index.ts`, and only in one direction. These are the planned cases:

   | Component | Owner | Also used by |
   |---|---|---|
   | `OrderTable` | orders | customers |
   | `DeliveryCard` | delivery | dashboard |
   | `StockLevelIndicator` | inventory | products |
   | `ProductionTaskList` | production | staff |

   At three features it moves to `components/shared`. When both apps need it, it moves to `packages/ui`.
3. The two apps never import from each other.
4. Import from the exact file in `packages/ui`, such as `@cake/ui/shared/status-badge`. The current `components/index.ts` re-exports everything and its parts import each other through it, which makes import loops easy. Don't extend it; retire it as files move.

## Inside a feature

```text
features/orders/
├─ index.ts              what other code may use
├─ order-list.tsx        fetches, passes data down
├─ order-details.tsx
├─ order-table.tsx
├─ order.columns.tsx
├─ order.schema.ts       Zod, for forms
├─ order.const.ts        ORDER_STATUS, labels
└─ payment-history.tsx
```

This keeps the `.columns`, `.schema` and `.const` endings you already use. Add a subfolder only past about 12 files.

## Composition

- **Page component:** gets data, handles loading, empty and error, passes plain props.
- **Business component:** shows it and reports actions with `onSomething`.
- **Shared and primitives:** know nothing of the source.

Prefer `children` and slots (`footer`, `action`) to long lists of on and off props. Past about four such props, split the component.

**When to share:** write it in the feature first. Move it when a second feature really uses it. The exceptions are the components already listed for both apps.

**When to split a file:** when a part has its own state, is reused, or the file passes about 300 lines. `ProductForm.tsx` has 684 lines and is the first candidate: one file per card.

**Server and client:** layouts and pages stay on the server, and only interactive parts run in the browser. The admin root layout is a client component today because it holds the query provider; that can move to a small component of its own. This matters most for the storefront, where product pages should arrive ready to read.

## Naming

| Thing | Style | Example |
|---|---|---|
| Component | PascalCase | `OrderItemCard` |
| File in new code | kebab-case | `order-item-card.tsx` |
| Feature folder | kebab-case, plural | `product-sets` |
| OMS route | singular, as today | `/product-set` |
| Storefront route | plural | `/products` |
| Hook | `use` and camelCase | `useVariantSelection` |
| Constants | Upper snake case | `ORDER_STATUS` |
| Handler prop, handler | `onX`, `handleX` | `onRemove`, `handleRemove` |
| Boolean prop | Plain word | `loading`, `disabled` |

Today, files under `ui/` use kebab-case and others use PascalCase. New files use kebab-case. Rename old ones only when moving them.

## What sharing components involves

For approval, not yet done.

| Topic | What to know |
|---|---|
| Feasibility | Checked in a throwaway copy outside the project: `apps/admin` builds with a shared package |
| Setup | The repository becomes one workspace with one lock file at the root. `apps/api` was not part of the check |
| Main risk | Tailwind must be told to read the shared folder. Without that, the build passes but some shared components lose their styling |
| When | At the start of storefront work, not before |

## Suggested order after approval

| Step | Change | Risk |
|---|---|---|
| 1 | Apply the tokens and fonts to `apps/admin` | Low: no component changes |
| 2 | Fix button hover, focus, placeholder and raw colors | Low |
| 3 | Add `StatusBadge`, `EmptyState`, `ErrorState`; replace copies | Low |
| 4 | Build new areas in `features/` | None for old code |
| 5 | Create `packages/ui` when the storefront starts; move `ui/` and shared parts | Medium: many import paths change at once |
| 6 | Move old feature folders when you next work on them | Low |

## Dependencies

| Need | Use | Status |
|---|---|---|
| Forms, data, tables, icons, toasts, dates | What is installed | No change |
| Checkbox, Badge, Dialog, Tabs | shadcn on Base UI | No new library |
| Dragging | `@dnd-kit/core` and `sortable`, used by `ImageUpload` | Move `Sortable` over, then remove `@dnd-kit/react` |
| Charts | shadcn Chart, which needs Recharts | **Needs approval** when the dashboard is built |
| Cart and builder draft | Zustand, already installed | No change |
