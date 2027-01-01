import { OrderChannel, Prisma, type OrderStatus } from "../../../generated/prisma/client"
import { prisma } from "../../lib/prisma"
import { reportPeriods, seriesBuckets, type Period, type SeriesUnit } from "./report.range"
import type { GetReport } from "./report.schema"

type Decimal = Prisma.Decimal

type SalesSums = {
  orders: number
  discountedOrders: number
  itemsTotal: Decimal
  discount: Decimal
  deliveryFee: Decimal
}
type SalesRow = SalesSums & { bucket: string; channel: OrderChannel }

const ZERO = new Prisma.Decimal(0)
const BUCKET_FORMAT: Record<SeriesUnit, string> = { day: "YYYY-MM-DD", month: "YYYY-MM" }

/** สำเร็จและยกเลิกเปลี่ยนต่อไม่ได้ แต่ละออเดอร์จึงเข้าสถานะนี้ได้ครั้งเดียว */
const enteredStatus = (status: OrderStatus, { from, to }: Period) => Prisma.sql`
  activity.type = 'STATUS_CHANGED' AND activity.to_status = ${status}::order_status
  AND activity.created_at >= ${from} AND activity.created_at < ${to}
`

const findSales = (period: Period, unit: SeriesUnit) => prisma.$queryRaw<SalesRow[]>`
  SELECT
    -- คอลัมน์เวลาเก็บเป็น UTC ไม่มีเขตเวลา ต้องบวกเป็นเวลาไทยก่อนตัดวัน
    to_char(activity.created_at + INTERVAL '7 hours', ${BUCKET_FORMAT[unit]}) AS bucket,
    "order".channel,
    COUNT(*)::int AS orders,
    COUNT(*) FILTER (WHERE "order".discount > 0)::int AS "discountedOrders",
    SUM("order".items_total) AS "itemsTotal",
    SUM("order".discount) AS discount,
    SUM("order".delivery_fee) AS "deliveryFee"
  FROM order_activity AS activity
  JOIN "order" ON "order".id = activity.order_id
  WHERE ${enteredStatus("COMPLETED", period)}
  GROUP BY 1, 2
`

const countNewOrders = ({ from, to }: Period) =>
  prisma.order.count({ where: { createdAt: { gte: from, lt: to } } })

const countCancelled = (period: Period) => prisma.$queryRaw<{ total: number }[]>`
  SELECT COUNT(*)::int AS total FROM order_activity AS activity
  WHERE ${enteredStatus("CANCELLED", period)}
`

const sumSales = (rows: SalesRow[]) => {
  const sums = rows.reduce<SalesSums>(
    (total, row) => ({
      orders: total.orders + row.orders,
      discountedOrders: total.discountedOrders + row.discountedOrders,
      itemsTotal: total.itemsTotal.plus(row.itemsTotal),
      discount: total.discount.plus(row.discount),
      deliveryFee: total.deliveryFee.plus(row.deliveryFee),
    }),
    { orders: 0, discountedOrders: 0, itemsTotal: ZERO, discount: ZERO, deliveryFee: ZERO },
  )
  const sales = sums.itemsTotal.minus(sums.discount)
  return {
    ...sums,
    sales,
    averageOrder: sums.orders
      ? sales.div(sums.orders).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
      : null,
  }
}

type Sales = ReturnType<typeof sumSales>

const toFigures = (sales: Sales, newOrders: number, [{ total }]: { total: number }[]) => ({
  itemsTotal: sales.itemsTotal.toFixed(2),
  discount: sales.discount.toFixed(2),
  discountedOrders: sales.discountedOrders,
  sales: sales.sales.toFixed(2),
  deliveryFee: sales.deliveryFee.toFixed(2),
  orders: sales.orders,
  averageOrder: sales.averageOrder?.toFixed(2) ?? null,
  newOrders,
  cancelledOrders: total,
})

/** `null` = ช่วงก่อนเป็น 0 จึงคิดเป็นเปอร์เซ็นต์ไม่ได้ */
const percentOf = (difference: Decimal, previous: Decimal) =>
  previous.isZero() ? null : difference.div(previous).times(100).toDecimalPlaces(1).toNumber()

const moneyChange = (current: Decimal, previous: Decimal) => {
  const difference = current.minus(previous)
  return { difference: difference.toFixed(2), percent: percentOf(difference, previous) }
}

const toChanges = (current: Sales, previous: Sales) => {
  const orders = new Prisma.Decimal(current.orders - previous.orders)
  return {
    sales: moneyChange(current.sales, previous.sales),
    orders: {
      difference: orders.toNumber(),
      percent: percentOf(orders, new Prisma.Decimal(previous.orders)),
    },
    averageOrder:
      current.averageOrder && previous.averageOrder
        ? moneyChange(current.averageOrder, previous.averageOrder)
        : null,
    discount: moneyChange(current.discount, previous.discount),
  }
}

const toChannels = (rows: SalesRow[]) =>
  Object.values(OrderChannel)
    .map((channel) => ({ channel, ...sumSales(rows.filter((row) => row.channel === channel)) }))
    .filter(({ orders }) => orders > 0)
    .sort((a, b) => b.sales.comparedTo(a.sales))
    .map(({ channel, orders, sales }) => ({ channel, orders, sales: sales.toFixed(2) }))

export const getSalesReport = async (query: GetReport) => {
  const { current, previous, range, previousRange } = reportPeriods(query, new Date())
  const { unit, buckets } = seriesBuckets(current)

  const [rows, newOrders, cancelled, previousRows, previousNewOrders, previousCancelled] =
    await prisma.$transaction(
      [
        findSales(current, unit),
        countNewOrders(current),
        countCancelled(current),
        findSales(previous, "month"),
        countNewOrders(previous),
        countCancelled(previous),
      ],
      // ทุก query ต้องเห็นข้อมูลชุดเดียวกัน แม้มีคนกดสำเร็จระหว่างอ่าน
      { isolationLevel: "RepeatableRead" },
    )
  const sales = sumSales(rows)
  const previousSales = sumSales(previousRows)

  return {
    range,
    previousRange,
    current: toFigures(sales, newOrders, cancelled),
    previous: toFigures(previousSales, previousNewOrders, previousCancelled),
    changes: toChanges(sales, previousSales),
    series: {
      unit,
      points: buckets.map(({ key, startDate, endDate }) => {
        const point = sumSales(rows.filter(({ bucket }) => bucket === key))
        return { startDate, endDate, orders: point.orders, sales: point.sales.toFixed(2) }
      }),
    },
    channels: toChannels(rows),
  }
}
