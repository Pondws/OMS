import { PaymentMethod, Prisma, type PaymentKind } from "../../../generated/prisma/client"
import { prisma } from "../../lib/prisma"
import { COUNTED_STATUS } from "../payment/payment.rules"
import { moneyChange } from "./report.change"
import { daysOf, reportPeriods, type Period } from "./report.range"
import type { GetReport } from "./report.schema"

type PaymentRow = {
  day: string
  kind: PaymentKind
  method: PaymentMethod
  amount: Prisma.Decimal
}

/** ใช้สถานะและวันที่เดียวกับยอดรวมของ GET /payments สองหน้าจึงต้องได้ยอดเท่ากัน */
const findPayments = ({ from, to }: Period) => prisma.$queryRaw<PaymentRow[]>`
  SELECT
    -- คอลัมน์เวลาเก็บเป็น UTC ไม่มีเขตเวลา ต้องบวกเป็นเวลาไทยก่อนตัดวัน
    to_char(created_at + INTERVAL '7 hours', 'YYYY-MM-DD') AS day,
    kind,
    method,
    SUM(amount) AS amount
  FROM payment
  WHERE status = ${COUNTED_STATUS}::payment_status AND created_at >= ${from} AND created_at < ${to}
  GROUP BY 1, 2, 3
`

const sumPending = ({ from, to }: Period) =>
  prisma.payment.aggregate({
    where: { status: "PENDING", createdAt: { gte: from, lt: to } },
    _count: true,
    _sum: { amount: true },
  })

const sumPayments = (rows: PaymentRow[]) => {
  const sumOf = (kind: PaymentKind) =>
    rows
      .filter((row) => row.kind === kind)
      .reduce((total, { amount }) => total.plus(amount), new Prisma.Decimal(0))
  const received = sumOf("RECEIPT")
  const refunded = sumOf("REFUND")
  return { received, refunded, net: received.minus(refunded) }
}

const toFigures = ({ received, refunded, net }: ReturnType<typeof sumPayments>) => ({
  received: received.toFixed(2),
  refunded: refunded.toFixed(2),
  net: net.toFixed(2),
})

export const getPaymentReport = async (query: GetReport) => {
  const { current, previous, range, previousRange } = reportPeriods(query, new Date())

  const [rows, pending, previousRows] = await prisma.$transaction(
    [findPayments(current), sumPending(current), findPayments(previous)],
    // ทุก query ต้องเห็นข้อมูลชุดเดียวกัน ไม่อย่างนั้นสลิปที่เพิ่งตรวจอาจถูกนับสองที่
    { isolationLevel: "RepeatableRead" },
  )
  const sums = sumPayments(rows)
  const previousSums = sumPayments(previousRows)

  return {
    range,
    previousRange,
    current: toFigures(sums),
    previous: toFigures(previousSums),
    changes: {
      received: moneyChange(sums.received, previousSums.received),
      refunded: moneyChange(sums.refunded, previousSums.refunded),
      net: moneyChange(sums.net, previousSums.net),
    },
    methods: Object.values(PaymentMethod).map((method) => ({
      method,
      ...toFigures(sumPayments(rows.filter((row) => row.method === method))),
    })),
    pending: {
      count: pending._count,
      amount: (pending._sum.amount ?? new Prisma.Decimal(0)).toFixed(2),
    },
    days: daysOf(current).map((day) => ({
      day,
      ...toFigures(sumPayments(rows.filter((row) => row.day === day))),
    })),
  }
}
