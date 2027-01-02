import { Prisma, type UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { findUsers } from "../../lib/find-users"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { inIdOrder, sortFirst } from "../../utils/sorting"
import { moneyActions, pendingAmountOf, receiptLimits } from "../payment/payment.rules"
import { addOrderNote } from "./add-order-note"
import { changeOrderStatus } from "./change-order-status"
import { createOrder } from "./create-order"
import { eraseWalkInOrder, hasErasableData } from "./erase-walk-in-order"
import { getSchedule } from "./get-schedule"
import { withLateRefund, withLateRefunds } from "./late-refunds"
import { ORDER_NOT_FOUND } from "./lock-order"
import { getStockLines } from "./order-stock"
import { editAccess, rescheduleAccess } from "./order.edit"
import { buildOrderWhere, summaryColumns, viewConditions } from "./order.filter"
import { depositMissingOf, moneySummary } from "./order.money"
import { toActivity, toImage, toPayment, toStatusStep } from "./order.response"
import { GetOrders, ORDER_VIEWS, OrderView } from "./order.schema"
import { orderDetailSelect, orderListSelect } from "./order.select"
import { orderSort } from "./order.sort"
import { movesStockNext, statusSteps } from "./order.status"
import { rescheduleOrder } from "./reschedule-order"
import { getSellableSet, getSellableSets } from "./sellable-sets"
import { getItemSales, getSellableSkus } from "./sellable-skus"
import { signImages } from "./sign-images"
import { updateOrder } from "./update-order"

type OrderCounts = Record<OrderView | "confirmed" | "ready" | "overdue", number> &
  Record<"outstandingAmount" | "toReturnAmount", Prisma.Decimal>

export const orderService = {
  getAll: async (query: GetOrders) => {
    const { page, limit } = query
    const { skip, take } = getPagination(page, limit)
    const where = buildOrderWhere(query)

    const [rows, [{ total }]] = await Promise.all([
      prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "order" WHERE ${where}
        ORDER BY ${sortFirst(orderSort, query.sort)} due_at, number
        LIMIT ${take} OFFSET ${skip}
      `,
      prisma.$queryRaw<{ total: number }[]>`
        SELECT COUNT(*)::int AS total FROM "order" WHERE ${where}
      `,
    ])
    const ids = rows.map(({ id }) => id)
    const orders = await withLateRefunds(
      prisma,
      await prisma.order.findMany({ where: { id: { in: ids } }, select: orderListSelect }),
    )

    return {
      data: inIdOrder(ids, orders).map(
        ({ items, _count, receivedAmount, refundedAmount, refundedAfterCompletion, ...order }) => {
          const money = moneySummary({
            ...order,
            receivedAmount,
            refundedAmount,
            refundedAfterCompletion,
          })
          return {
            ...order,
            total: order.total.toFixed(2),
            paymentStatus: money.paymentStatus,
            amountToReturn: money.amountToReturn.toFixed(2),
            firstItem: items[0] ?? null,
            itemCount: _count.items,
          }
        },
      ),
      meta: getPaginationMeta(page, limit, total),
    }
  },
  getCounts: async () => {
    const now = new Date()
    const conditions = viewConditions(now)
    const columns = ORDER_VIEWS.map(
      (view) =>
        Prisma.sql`COUNT(*) FILTER (WHERE ${conditions[view]})::int AS ${Prisma.raw(`"${view}"`)}`,
    )
    const [{ outstandingAmount, toReturnAmount, ...counts }] = await prisma.$queryRaw<
      OrderCounts[]
    >`
      SELECT ${Prisma.join([...columns, ...summaryColumns(now)])} FROM "order"
    `
    return {
      ...counts,
      outstandingAmount: outstandingAmount.toFixed(2),
      toReturnAmount: toReturnAmount.toFixed(2),
    }
  },
  getById: async (role: UserRole, id: string) => {
    const found = await prisma.order.findUnique({ where: { id }, select: orderDetailSelect })
    if (!found) throw new AppError(404, ORDER_NOT_FOUND)
    const order = await withLateRefund(prisma, found)

    const { items, payments, activities, customer, ...rest } = order
    const { total, itemsTotal, discount, discountReason, deliveryFee, ...withLedger } = rest
    const {
      receivedAmount: _received,
      refundedAmount: _refunded,
      refundedAfterCompletion: _late,
      ...fields
    } = withLedger
    const money = moneySummary(order)
    const pendingAmount = pendingAmountOf(payments)
    const { receivable, depositShortfall } = receiptLimits(order, pendingAmount)
    const accessFacts = {
      status: order.status,
      role,
      isCustomerErased: !!customer?.deletedAt,
    }
    const { isAllowed, isFinal, blocker } = editAccess(accessFacts)
    const reschedule = rescheduleAccess(accessFacts)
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
      rescheduling: reschedule.isFinal
        ? null
        : { isAllowed: reschedule.isAllowed, blocker: reschedule.blocker },
      // null = ไม่มีอะไรให้ล้าง ส่วนลูกค้าในระบบลบจากหน้าลูกค้า
      personalData: hasErasableData({ ...order, customerId: customer?.id ?? null })
        ? { canErase: hasPermission(role, "order", "manage") }
        : null,
      statusSteps: statusSteps({
        ...order,
        role,
        pendingAmount,
        hasCustomCake: items.some(({ type }) => type === "CUSTOM"),
        stockLines,
      }).map(toStatusStep),
      items: items.map(({ images, components, ...item }) => ({
        ...item,
        components: components.map(({ skuCode: _skuCode, ...component }) => ({
          ...component,
          available: sales?.availableOf.get(component.skuId) ?? null,
          extraPrice: component.extraPrice.toFixed(2),
        })),
        unitPrice: item.unitPrice.toFixed(2),
        sale: sales?.saleOf.get(item.id) ?? null,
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
  reschedule: rescheduleOrder,
  erasePersonalData: eraseWalkInOrder,
  getSchedule,
  getSellableSkus,
  getSellableSets,
  getSellableSet,
}
