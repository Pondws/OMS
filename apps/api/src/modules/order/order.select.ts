import { Prisma } from "../../../generated/prisma/client"
import { stockItemSelect } from "./order-stock"

const moneySelect = {
  status: true,
  total: true,
  receivedAmount: true,
  refundedAmount: true,
} satisfies Prisma.OrderSelect

/** ไม่มีเบอร์ ที่อยู่ และการแพ้ เพราะตารางไม่ได้แสดง */
export const orderListSelect = {
  ...moneySelect,
  id: true,
  number: true,
  customerName: true,
  fulfillment: true,
  dueAt: true,
  createdAt: true,
  items: {
    orderBy: { sortOrder: "asc" },
    take: 1,
    select: { name: true, variantLabel: true, quantity: true },
  },
  _count: { select: { items: true } },
} satisfies Prisma.OrderSelect

export const orderScheduleSelect = {
  ...moneySelect,
  id: true,
  number: true,
  dueAt: true,
  fulfillment: true,
  customerName: true,
  customerPhone: true,
  recipientName: true,
  recipientPhone: true,
  address: true,
  postalCode: true,
  items: {
    orderBy: { sortOrder: "asc" },
    select: { name: true, variantLabel: true, quantity: true },
  },
  payments: { select: { kind: true, status: true, amount: true } },
} satisfies Prisma.OrderSelect

export const orderActivitySelect = {
  id: true,
  type: true,
  fromStatus: true,
  toStatus: true,
  note: true,
  createdById: true,
  createdAt: true,
  payment: { select: { id: true, kind: true, method: true, amount: true } },
} satisfies Prisma.OrderActivitySelect

export const orderDetailSelect = {
  ...moneySelect,
  id: true,
  number: true,
  channel: true,
  customer: { select: { id: true, allergies: true, deletedAt: true } },
  customerName: true,
  customerPhone: true,
  fulfillment: true,
  dueAt: true,
  recipientName: true,
  recipientPhone: true,
  address: true,
  postalCode: true,
  itemsTotal: true,
  discount: true,
  discountReason: true,
  deliveryFee: true,
  allergyNote: true,
  instructions: true,
  createdAt: true,
  updatedAt: true,
  items: {
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      type: true,
      ...stockItemSelect,
      setId: true,
      details: true,
      cakeMessage: true,
      unitPrice: true,
      components: {
        orderBy: { sortOrder: "asc" },
        select: { ...stockItemSelect.components.select, groupName: true, extraPrice: true },
      },
      images: { orderBy: { sortOrder: "asc" }, select: { path: true } },
    },
  },
  payments: {
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      kind: true,
      method: true,
      status: true,
      amount: true,
      slipPath: true,
      reason: true,
      createdById: true,
      createdAt: true,
      checkedById: true,
      checkedAt: true,
    },
  },
  activities: {
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: orderActivitySelect,
  },
} satisfies Prisma.OrderSelect
