import type { ProductionType } from "./production.types"

/** ต้องตรงกับคำตอบใน production.test.ts ของ API */
export const listItem: ProductionType.ListItem = {
  id: "a",
  number: 1042,
  status: "IN_PRODUCTION",
  dueAt: "2026-12-20T09:00:00.000Z",
  fulfillment: "DELIVERY",
  hasAllergy: true,
  editedAt: null,
  imageCount: 1,
  items: [
    {
      type: "CUSTOM",
      name: "เค้กวันเกิด",
      variantLabel: null,
      quantity: 1,
      cakeMessage: "สุขสันต์วันเกิด",
      components: [],
    },
  ],
}

export const ticket: ProductionType.Ticket = {
  ...listItem,
  updatedAt: "2026-12-18T09:00:00.000Z",
  customerAllergies: "ถั่ว",
  allergyNote: null,
  instructions: null,
  items: [
    {
      ...listItem.items[0],
      details: "2 ปอนด์ สีชมพู",
      images: [{ path: "references/a.webp", url: "https://old/a", smallUrl: "https://old/a-sm" }],
    },
  ],
  steps: [
    {
      to: "READY",
      isPrimary: true,
      isAllowed: true,
      blockers: [],
      notices: ["จะตัดสต็อก: คุกกี้ 2 ชิ้น"],
    },
  ],
}
