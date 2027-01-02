import { Prisma, type UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
import { addDays, startOfThaiDay } from "../../utils/thai-day"
import { changeOrderStatus } from "../order/change-order-status"
import { getStockLines } from "../order/order-stock"
import { toImage } from "../order/order.response"
import { findTransition, statusSteps } from "../order/order.status"
import { signImages } from "../order/sign-images"
import type { GetProductionOrders } from "./production.schema"
import { productionDetailSelect, productionListSelect } from "./production.select"

type ListRow = Prisma.OrderGetPayload<{ select: typeof productionListSelect }>
type DetailRow = Prisma.OrderGetPayload<{ select: typeof productionDetailSelect }>

const MAX_TICKETS = 100
const ZERO = new Prisma.Decimal(0)

const dueBefore = (view: GetProductionOrders["view"]) => {
  const today = startOfThaiDay(new Date())
  if (view === "today") return addDays(today, 1)
  if (view === "week") return addDays(today, 7)
}

/** ของชิ้นเดียวกันจากหลายกลุ่มเป็นบรรทัดเดียว ครัวจึงเห็นจำนวนที่ต้องเตรียมจริง */
const toComponents = (components: ListRow["items"][number]["components"]) => {
  const merged = new Map<string, { name: string; variantLabel: string | null; quantity: number }>()
  for (const { skuId, name, variantLabel, quantity } of components) {
    const total = (merged.get(skuId)?.quantity ?? 0) + quantity
    merged.set(skuId, { name, variantLabel, quantity: total })
  }
  return [...merged.values()]
}

const toTicket = (order: Omit<ListRow, "items">) => ({
  id: order.id,
  number: order.number,
  status: order.status,
  dueAt: order.dueAt,
  fulfillment: order.fulfillment,
  hasAllergy: !!(order.customer?.allergies || order.allergyNote),
  editedAt: order.activities[0]?.createdAt ?? null,
})

const getSteps = async (role: UserRole, order: DetailRow) => {
  const canChange = hasPermission(role, "production", "edit")
  const steps = statusSteps({
    status: order.status,
    role,
    // ขั้นของครัวไม่ขึ้นกับเงิน จึงไม่อ่านยอดจริงมา ส่วนตอนเปลี่ยนสถานะ changeOrderStatus ใช้ยอดจริง
    total: ZERO,
    receivedAmount: ZERO,
    refundedAmount: ZERO,
    refundedAfterCompletion: ZERO,
    pendingAmount: ZERO,
    hasCustomCake: order.items.some(({ type }) => type === "CUSTOM"),
    stockLines: order.status === "READY" ? [] : await getStockLines(prisma, order),
  })
  return steps
    .filter(({ to }) => findTransition(order.status, to)?.isKitchen)
    .map(({ to, isPrimary, isAllowed, blockers, notices }) => ({
      to,
      isPrimary,
      isAllowed: canChange && isAllowed,
      // พนักงานมีสิทธิ์ออเดอร์ statusSteps จึงบอกว่าทำได้ แต่ POST ของโมดูลนี้ไม่รับ
      blockers: [
        ...(canChange ? [] : ["เปลี่ยนสถานะได้ที่หน้าออเดอร์"]),
        ...blockers.map(({ message }) => message),
      ],
      notices: canChange ? notices : [],
    }))
}

export const productionService = {
  getAll: async ({ view, customOnly }: GetProductionOrders) => {
    const where = {
      status: { in: ["CONFIRMED", "IN_PRODUCTION"] },
      dueAt: { lt: dueBefore(view) },
      ...(customOnly && { items: { some: { type: "CUSTOM" } } }),
    } satisfies Prisma.OrderWhereInput

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        select: productionListSelect,
        orderBy: [{ dueAt: "asc" }, { number: "asc" }],
        take: MAX_TICKETS,
      }),
      prisma.order.count({ where }),
    ])

    return {
      data: orders.map(({ items, ...order }) => ({
        ...toTicket(order),
        imageCount: items.reduce((sum, { _count }) => sum + _count.images, 0),
        items: items.map(({ _count, components, ...item }) => ({
          ...item,
          components: toComponents(components),
        })),
      })),
      meta: { total },
    }
  },
  getById: async (role: UserRole, id: string) => {
    const order = await prisma.order.findFirst({
      where: { id, status: { in: ["CONFIRMED", "IN_PRODUCTION", "READY"] } },
      select: productionDetailSelect,
    })
    if (!order) {
      throw new AppError(404, "ไม่พบใบงานนี้ ออเดอร์อาจถูกยกเลิกหรือเปลี่ยนสถานะไปแล้ว")
    }

    const paths = order.items.flatMap(({ images }) => images.map(({ path }) => path))
    const [urls, steps] = await Promise.all([signImages(id, paths), getSteps(role, order)])

    return {
      ...toTicket(order),
      imageCount: paths.length,
      updatedAt: order.updatedAt,
      // ค่าปัจจุบันของลูกค้า ไม่ใช่ตอนสั่ง เพราะข้อมูลแพ้อาหารที่เก่าอาจเป็นอันตราย
      customerAllergies: order.customer?.allergies ?? null,
      allergyNote: order.allergyNote,
      instructions: order.instructions,
      items: order.items.map(
        ({ skuId: _skuId, skuCode: _skuCode, images, components, ...item }) => ({
          ...item,
          components: toComponents(components),
          images: images.map(({ path }) => ({ path, ...toImage(path, urls) })),
        }),
      ),
      steps,
    }
  },
  changeStatus: changeOrderStatus,
}
