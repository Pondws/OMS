import type { OrderActivityType, Prisma } from "../../../generated/prisma/client"
import { formatThaiDateTime } from "../../utils/thai-day"

const TITLE = "เลื่อนนัด: "
const REASON = "\nเหตุผล: "

/** บรรทัดแรกเก็บไว้เป็นหลักฐานเสมอ ส่วนเหตุผลอาจพูดถึงลูกค้า จึงถูกตัดออกเมื่อล้างข้อมูล */
export const rescheduleNote = (before: Date, after: Date, reason: string) =>
  `${TITLE}${formatThaiDateTime(before)} เป็น ${formatThaiDateTime(after)}${REASON}${reason}`

export const hasRescheduleReason = ({
  type,
  note,
}: {
  type: OrderActivityType
  note: string | null
}) => type === "EDITED" && !!note?.startsWith(TITLE) && note.includes(REASON)

/** ผู้เรียกต้องล็อกออเดอร์แล้ว คืนจำนวนที่ล้าง */
export const eraseRescheduleReasons = async (
  tx: Prisma.TransactionClient,
  where: Prisma.OrderWhereInput,
) => {
  const activities = await tx.orderActivity.findMany({
    where: {
      order: where,
      type: "EDITED",
      AND: [{ note: { startsWith: TITLE } }, { note: { contains: REASON } }],
    },
    select: { id: true },
  })
  if (!activities.length) return 0
  const ids = activities.map(({ id }) => id)
  return tx.$executeRaw`
    UPDATE order_activity SET note = split_part(note, E'\n', 1) WHERE id = ANY(${ids}::uuid[])
  `
}
