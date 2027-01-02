import type { Prisma } from "../../../generated/prisma/client"
import { stockItemSelect } from "../order/order-stock"

// ใบงานถูกพิมพ์และวางทิ้งไว้ได้ จึงห้ามเพิ่มราคา ยอดเงิน ชื่อ เบอร์ ที่อยู่ หรือข้อความในประวัติ
const ticketSelect = {
  id: true,
  number: true,
  status: true,
  dueAt: true,
  fulfillment: true,
  allergyNote: true,
  customer: { select: { allergies: true } },
  activities: {
    where: { type: "EDITED" },
    orderBy: { createdAt: "desc" },
    take: 1,
    select: { createdAt: true },
  },
} satisfies Prisma.OrderSelect

const itemSelect = {
  type: true,
  name: true,
  variantLabel: true,
  quantity: true,
  cakeMessage: true,
  // ใช้ skuId รวมของชิ้นเดียวกันเท่านั้น ไม่ส่งออกไป
  components: {
    orderBy: { sortOrder: "asc" },
    select: { skuId: true, name: true, variantLabel: true, quantity: true },
  },
} satisfies Prisma.OrderItemSelect

export const productionListSelect = {
  ...ticketSelect,
  items: {
    orderBy: { sortOrder: "asc" },
    select: { ...itemSelect, _count: { select: { images: true } } },
  },
} satisfies Prisma.OrderSelect

export const productionDetailSelect = {
  ...ticketSelect,
  instructions: true,
  updatedAt: true,
  items: {
    orderBy: { sortOrder: "asc" },
    select: {
      ...itemSelect,
      ...stockItemSelect,
      details: true,
      images: { orderBy: { sortOrder: "asc" }, select: { path: true } },
    },
  },
} satisfies Prisma.OrderSelect
