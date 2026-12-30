import { Prisma, type UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { findUsers } from "../../lib/find-users"
import { signOrderFiles, smallImagePath } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { moneyActions, pendingAmountOf, receiptLimits } from "../payment/payment.rules"
import { addOrderNote } from "./add-order-note"
import { changeOrderStatus } from "./change-order-status"
import { createOrder } from "./create-order"
import { ORDER_NOT_FOUND } from "./lock-order"
import { getStockLines } from "./order-stock"
import { editAccess } from "./order.edit"
import { buildOrderWhere, viewConditions } from "./order.filter"
import { depositMissingOf, moneySummary } from "./order.money"
import { toActivity, toImage, toPayment, toStatusStep } from "./order.response"
import { GetOrders, ORDER_VIEWS, OrderView } from "./order.schema"
import { orderDetailSelect, orderListSelect } from "./order.select"
import { movesStockNext, statusSteps } from "./order.status"
import { getItemSales, getSellableSkus } from "./sellable-skus"
import { updateOrder } from "./update-order"

const signImages = async (orderId: string, paths: string[]) => {
  try {
    return await signOrderFiles(paths.flatMap((path) => [path, smallImagePath(path)]))
  } catch (error) {
    // ดูออเดอร์ต้องทำได้แม้ storage ล่ม และ log เฉพาะข้อความ เพราะตัว error อาจมีลิงก์ติดมา
    const message = error instanceof Error ? error.message : "ไม่ทราบสาเหตุ"
    console.error("[order] สร้างลิงก์รูปไม่ได้", orderId, message)
    return new Map<string, string>()
  }
}

export const orderService = {
  getAll: async (query: GetOrders) => {
    const { skip, take } = getPagination(query.page, query.limit)
    const where = buildOrderWhere(query)
    const direction = query.sort === "dueAtDesc" ? "desc" : "asc"
    const orderBy = Prisma.raw(`due_at ${direction}, number ${direction}`)

    const [ids, [{ total }]] = await Promise.all([
      prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "order" WHERE ${where} ORDER BY ${orderBy} LIMIT ${take} OFFSET ${skip}
      `,
      prisma.$queryRaw<{ total: number }[]>`
        SELECT COUNT(*)::int AS total FROM "order" WHERE ${where}
      `,
    ])
    const orders = await prisma.order.findMany({
      where: { id: { in: ids.map(({ id }) => id) } },
      select: orderListSelect,
      orderBy: [{ dueAt: direction }, { number: direction }],
    })

    return {
      data: orders.map(({ items, _count, receivedAmount, refundedAmount, ...order }) => ({
        ...order,
        total: order.total.toFixed(2),
        paymentStatus: moneySummary({ ...order, receivedAmount, refundedAmount }).paymentStatus,
        firstItem: items[0] ?? null,
        itemCount: _count.items,
      })),
      meta: getPaginationMeta(query.page, query.limit, total),
    }
  },
  getCounts: async () => {
    const conditions = viewConditions()
    const columns = ORDER_VIEWS.map(
      (view) =>
        Prisma.sql`COUNT(*) FILTER (WHERE ${conditions[view]})::int AS ${Prisma.raw(`"${view}"`)}`,
    )
    const [counts] = await prisma.$queryRaw<Record<OrderView, number>[]>`
      SELECT ${Prisma.join(columns)} FROM "order"
    `
    return counts
  },
  getById: async (role: UserRole, id: string) => {
    const order = await prisma.order.findUnique({ where: { id }, select: orderDetailSelect })
    if (!order) throw new AppError(404, ORDER_NOT_FOUND)

    const { items, payments, activities, customer, ...rest } = order
    const { total, itemsTotal, discount, discountReason, deliveryFee, ...withLedger } = rest
    const { receivedAmount: _received, refundedAmount: _refunded, ...fields } = withLedger
    const money = moneySummary(order)
    const pendingAmount = pendingAmountOf(payments)
    const { receivable, depositShortfall } = receiptLimits(order, pendingAmount)
    const { isAllowed, isFinal, blocker } = editAccess({
      status: order.status,
      role,
      isCustomerErased: !!customer?.deletedAt,
    })
    const [urls, users, stockLines, sales] = await Promise.all([
      signImages(id, [
        ...items.flatMap(({ images }) => images.map(({ path }) => path)),
        ...payments.flatMap(({ slipPath }) => slipPath ?? []),
      ]),
      findUsers([
        ...activities.map(({ createdById }) => createdById),
        ...payments.flatMap(({ createdById, checkedById }) => [createdById, checkedById]),
      ]),
      movesStockNext(order.status) ? getStockLines(prisma, order) : [],
      isAllowed ? getItemSales(items) : null,
    ])

    return {
      ...fields,
      customer: customer && {
        id: customer.id,
        // ค่าปัจจุบันของลูกค้า ไม่ใช่ตอนสั่ง เพราะข้อมูลแพ้อาหารที่เก่าอาจเป็นอันตราย
        allergies: customer.allergies,
        isDeleted: !!customer.deletedAt,
      },
      money: {
        itemsTotal: itemsTotal.toFixed(2),
        discount: discount.toFixed(2),
        discountReason,
        deliveryFee: deliveryFee.toFixed(2),
        total: total.toFixed(2),
        paymentStatus: money.paymentStatus,
        netReceived: money.netReceived.toFixed(2),
        depositRequired: money.depositRequired.toFixed(2),
        outstanding: money.outstanding.toFixed(2),
        amountToReturn: money.amountToReturn.toFixed(2),
        pendingAmount: pendingAmount.toFixed(2),
        receivable: receivable.toFixed(2),
        depositShortfall: depositShortfall.toFixed(2),
        depositMissing: depositMissingOf(order).toFixed(2),
        actions: moneyActions(role, { receivable, netReceived: money.netReceived }),
      },
      // null = แก้ไม่ได้อีกแล้ว เหมือน statusSteps ที่ว่าง
      editing: isFinal ? null : { isAllowed, blocker },
      statusSteps: statusSteps({
        ...order,
        role,
        pendingAmount,
        hasCustomCake: items.some(({ type }) => type === "CUSTOM"),
        stockLines,
      }).map(toStatusStep),
      items: items.map(({ images, ...item }) => ({
        ...item,
        unitPrice: item.unitPrice.toFixed(2),
        sale: sales?.get(item.id) ?? null,
        lineTotal: item.unitPrice.times(item.quantity).toFixed(2),
        images: images.map(({ path }) => ({ path, ...toImage(path, urls) })),
      })),
      payments: payments.map((payment) =>
        toPayment(payment, { role, netReceived: money.netReceived, urls, users }),
      ),
      activities: activities.map((activity) => toActivity(activity, users)),
    }
  },
  create: createOrder,
  update: updateOrder,
  addNote: addOrderNote,
  changeStatus: changeOrderStatus,
  getSellableSkus,
}
