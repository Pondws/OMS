import { CardBody } from "@/components/shared/card-body"
import { formatThaiDateTime } from "@/lib/day"

import { OrderNoteForm } from "./order-note-form"
import { getActivityTitle } from "./order.display"
import type { OrderType } from "./order.types"

function ActivityNote({ activity }: { activity: OrderType.Activity }) {
  if (activity.note) {
    return <p className="mt-1 wrap-anywhere whitespace-pre-line">{activity.note}</p>
  }
  if (activity.type !== "NOTE") return null
  return <p className="mt-1 text-muted-foreground">ข้อความถูกล้างแล้ว เพราะเปลี่ยนลูกค้าหรือลบข้อมูลลูกค้า</p>
}

export function OrderActivities({
  order,
}: {
  order: Pick<OrderType.Detail, "id" | "activities" | "customer">
}) {
  return (
    <CardBody title="ประวัติ" description="ใหม่สุดก่อน แก้หรือลบไม่ได้">
      {order.customer?.isDeleted ? (
        <p className="rounded-md bg-muted p-3 text-sm">
          เพิ่มบันทึกไม่ได้ เพราะข้อมูลลูกค้าของออเดอร์นี้ถูกลบแล้ว
        </p>
      ) : (
        <OrderNoteForm orderId={order.id} customerId={order.customer?.id ?? null} />
      )}
      <ul className="mt-4 divide-y border-t text-sm">
        {order.activities.map((activity) => (
          <li key={activity.id} className="py-3 last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className="font-semibold">{getActivityTitle(activity)}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {activity.createdBy?.name ?? "ไม่พบบัญชีผู้ทำ"} ·{" "}
                {formatThaiDateTime(activity.createdAt)}
              </p>
            </div>
            <ActivityNote activity={activity} />
          </li>
        ))}
      </ul>
    </CardBody>
  )
}
