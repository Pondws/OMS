import Link from "next/link"

import { formatOrderNumber, getOrderPath } from "@/lib/order-ref"

/** เลขออเดอร์ในตารางที่กดแถวแล้วไปหน้าออเดอร์เหมือนกัน */
export function OrderNumberLink({ order }: { order: { id: string; number: number } }) {
  return (
    <Link
      href={getOrderPath(order.id)}
      // แถวเปิดหน้าเดียวกันอยู่แล้ว ถ้าไม่หยุดจะเปิดซ้ำ
      onClick={(e) => e.stopPropagation()}
      className="rounded-sm font-medium text-link tabular-nums underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {formatOrderNumber(order.number)}
    </Link>
  )
}

/** ชื่อที่คัดลอกไว้ในออเดอร์ null = ลูกค้าหน้าร้านที่ไม่ได้บอกชื่อ หรือลูกค้าที่ถูกลบข้อมูลแล้ว */
export function OrderCustomerName({ name }: { name: string | null }) {
  if (!name) return <span className="text-muted-foreground">ไม่ระบุชื่อ</span>
  return <span title={name}>{name}</span>
}
