# Component inventory

> **For the OMS, use [the oms folder](./oms/00-overview.md).** It replaces the OMS business components here. Statuses, roles and pages changed there.

Every component in the system: 29 primitives and 61 shared, business and layout components. Specifications are in [03-component-system.md](./03-component-system.md).

**Action:** Keep (use as it is, plus tokens), Change or Extend (same component, more ability), Rename, Consolidate (several patterns become one), Add (new).

## Primitives

| Component | Action | Source |
|---|---|---|
| Button | Keep | `ui/button` |
| Input | Change | `ui/input` |
| Textarea | Keep | `ui/textarea` |
| Select | Keep | `ui/select`, `Select` |
| Checkbox | Add | shadcn |
| Radio | Keep | `ui/radio-group` |
| Switch | Keep | `ui/switch` |
| Label | Keep | `ui/label` |
| Badge | Add | shadcn |
| Avatar | Keep | `ui/avatar` |
| Separator | Keep | `ui/separator` |
| Skeleton | Keep | `ui/skeleton` |
| Spinner | Keep | `ui/spinner` |
| Tooltip | Keep | `ui/tooltip` |
| Popover | Keep | `ui/popover` |
| Dialog | Add | shadcn |
| AlertDialog | Keep | `ui/alert-dialog` |
| Sheet | Keep | `ui/sheet` |
| DropdownMenu | Keep | `ui/dropdown-menu` |
| Tabs | Add | shadcn |
| Calendar | Keep | `ui/calendar` |
| Pagination | Keep | `ui/pagination` |
| Combobox | Keep | `ui/combobox` |
| Field | Keep | `ui/field` |
| InputGroup | Keep | `ui/input-group` |
| Breadcrumb | Keep | `ui/breadcrumb` |
| Card | Keep | `ui/card` |
| Collapsible | Keep | `ui/collapsible` |
| Table | Keep | `ui/table` |

## Shared, business and layout

"Pages" counts the page specifications that list the component directly.

| Component | Group | Action | Today | Home | OMS pages | Storefront pages |
|---|---|---|---|---|---|---|
| PageHeader | Shared | Rename | `Header` | `packages/ui/src/shared` | 35 | – |
| SectionHeader | Shared | Add | – | `packages/ui/src/shared` | – | 1 |
| CardBody | Shared | Keep | `CardBody` | `packages/ui/src/shared` | 11 | 2 |
| SearchInput | Shared | Add | – | `packages/ui/src/shared` | 12 | 1 |
| FilterBar | Shared | Add | – | `packages/ui/src/shared` | 8 | 1 |
| FilterChip | Shared | Add | – | `packages/ui/src/shared` | 5 | 3 |
| DataTable | Shared | Extend | `DataTable` | `packages/ui/src/shared` | 14 | – |
| FormTable | Shared | Keep | `FormTable` | `packages/ui/src/shared` | 3 | – |
| FormField | Shared | Consolidate | `ui/field`, and labels built into `Input` and `Autocomplete` | `packages/ui/src/shared` | 11 | 5 |
| Autocomplete | Shared | Keep | `Autocomplete` | `packages/ui/src/shared` | 4 | – |
| DateRangePicker | Shared | Rename | `DatePicker` | `packages/ui/src/shared` | 8 | – |
| ImageUpload | Shared | Keep | `ImageUpload` | `packages/ui/src/shared` | 5 | 1 |
| ImageGallery | Shared | Add | – | `packages/ui/src/shared` | 3 | 2 |
| PriceDisplay | Shared | Add | – | `packages/ui/src/shared` | 3 | 2 |
| PriceSummary | Shared | Add | – | `packages/ui/src/shared` | 2 | 5 |
| StatusBadge | Shared | Add | Pills rewritten in Inventory, ProductTag, ProductVariant | `packages/ui/src/shared` | 18 | 4 |
| CategoryLabel | Shared | Add | – | `packages/ui/src/shared` | 7 | 2 |
| Timeline | Shared | Add | – | `packages/ui/src/shared` | 3 | 3 |
| Stepper | Custom cake | Add | – | `apps/storefront/src/features/custom-cake` | – | 1 |
| QuantityStepper | Shared | Add | – | `packages/ui/src/shared` | 3 | 2 |
| EmptyState | Shared | Add | – | `packages/ui/src/shared` | All | All |
| ErrorState | Shared | Add | Error text in `AuthGuard`, `InventorySheet` | `packages/ui/src/shared` | All | All |
| LoadingState | Shared | Extend | `Loading` | `packages/ui/src/shared` | App start | – |
| ConfirmDialog | Shared | Add | – | `packages/ui/src/shared` | 10 | 4 |
| SideSheet | Shared | Keep | `SideSheet` | `packages/ui/src/shared` | 3 | 2 |
| SortableList | Shared | Extend | `Sortable` | `packages/ui/src/shared` | 3 | – |
| StickyActionBar | Shared | Add | – | `packages/ui/src/shared` | 7 | 5 |
| ProductImage | Product | Add | – | `packages/ui/src/product` | 3 | 1 |
| ProductOptionGroup | Product | Add | – | `packages/ui/src/product` | 4 | 3 |
| ProductOptionItem | Product | Add | – | `packages/ui/src/product` | – | 2 |
| ProductCard | Product | Add | – | `apps/storefront/src/features/catalog` | – | 2 |
| ProductGrid | Product | Add | – | `apps/storefront/src/features/catalog` | – | 3 |
| ProductAddonSelector | Product | Add | – | `packages/ui/src/product` | 1 | 2 |
| CakeMessageInput | Custom cake | Add | – | `packages/ui/src/product` | 1 | 3 |
| CakePreview | Custom cake | Add | – | `apps/storefront/src/features/custom-cake` | – | 1 |
| CustomizationSummary | Custom cake | Add | – | `packages/ui/src/product` | 3 | 3 |
| OrderItemCard | Order | Add | – | `packages/ui/src/order` | 2 | 3 |
| OrderSummary | Order | Add | – | `packages/ui/src/order` | 1 | 2 |
| OrderCard | Order | Add | – | `packages/ui/src/order` | 2 | 1 |
| OrderTable | Order | Add | – | `apps/admin/src/features/orders` | 2 | – |
| PaymentHistory | Order | Add | – | `apps/admin/src/features/orders` | 1 | – |
| CustomerInfoCard | Order | Add | – | `apps/admin/src/components/shared` | 3 | – |
| FulfillmentPicker | Delivery and pickup | Add | – | `packages/ui/src/fulfillment` | 1 | 1 |
| DeliveryCard | Delivery and pickup | Add | – | `apps/admin/src/features/delivery` | 3 | – |
| FulfillmentSchedule | Delivery and pickup | Add | – | `apps/admin/src/features/delivery` | 1 | – |
| InventoryTable | Inventory | Extend | `InventoryTable` | `apps/admin/src/features/inventory` | 2 | – |
| StockLevelIndicator | Inventory | Add | – | `apps/admin/src/features/inventory` | 3 | – |
| StockMovementList | Inventory | Rename | `InventoryHistory` | `apps/admin/src/features/inventory` | 2 | – |
| StockAdjustForm | Inventory | Rename | `InventoryAdjustForm` | `apps/admin/src/features/inventory` | 2 | – |
| ProductionBoard | Production | Add | – | `apps/admin/src/features/production` | 1 | – |
| ProductionCard | Production | Add | – | `apps/admin/src/features/production` | 2 | – |
| ProductionCalendar | Production | Add | – | `apps/admin/src/features/production` | 1 | – |
| ProductionTaskList | Production | Add | – | `apps/admin/src/features/production` | 3 | – |
| StaffAssignment | Production | Add | – | `apps/admin/src/features/production` | 2 | – |
| StatCard | Insight | Add | – | `apps/admin/src/components/shared` | 7 | – |
| ChartCard | Insight | Add | – | `apps/admin/src/components/shared` | 5 | – |
| AppSidebar | Layout | Extend | `Sidebar` | `apps/admin/src/components/layout` | All | – |
| AppTopBar | Layout | Add | The bare sidebar button in the protected layout | `apps/admin/src/components/layout` | All | – |
| StoreHeader | Layout | Add | – | `apps/storefront/src/components/layout` | – | 10 |
| StoreFooter | Layout | Add | – | `apps/storefront/src/components/layout` | – | 7 |
| AccountNav | Layout | Add | – | `apps/storefront/src/components/layout` | – | 4 |

## Merged: names from the brief that are not separate components

22 requested names are covered by another component. This follows the brief's own rule against wrappers without a purpose.

| Brief asks for | Use | How |
|---|---|---|
| ImageUploader | ImageUpload | Already exists under this name |
| ReferenceImageUploader | ImageUpload | Same control with `multiple` and `maxFiles={5}` |
| ProductGallery | ImageGallery | A product gallery is the large version |
| ProductPrice | PriceDisplay | Same formatting job |
| ProductSetCard | ProductCard | Differs by one line: the item count |
| ProductVariantSelector | ProductOptionGroup | Same question and answers. Which combinations exist is worked out in a hook, `useVariantSelection` |
| CakeSizeSelector | ProductOptionGroup | `display="card"` |
| CakeFlavorSelector | ProductOptionGroup | `display="image"` |
| CakeFillingSelector | ProductOptionGroup | `display="card"` |
| CakeCreamSelector | ProductOptionGroup | `display="card"` |
| CakeColorSelector | ProductOptionGroup | `display="swatch"` |
| CakeDecorationSelector | ProductOptionGroup | `display="image"`, `multiple` |
| OrderStatusBadge | StatusBadge | Status list `ORDER_STATUS` |
| ProductionStatusBadge | StatusBadge | Status list `PRODUCTION_STATUS` |
| DeliveryStatusBadge | StatusBadge | Status lists `DELIVERY_STATUS` and `PICKUP_STATUS` |
| StockStatusBadge | StatusBadge | Status list `STOCK_STATUS` |
| OrderTimeline | Timeline | Also used for production history |
| PaymentSummary | PriceSummary | Adds `paid` and `balance` |
| IngredientCard | InventoryTable | The phone card of the ingredient table |
| ProductionTaskCard | ProductionTaskList | A step is a row in a checklist, not a card |
| PickupSchedule | FulfillmentSchedule | `type="pickup"` |
| DeliverySchedule | FulfillmentSchedule | `type="delivery"` |
