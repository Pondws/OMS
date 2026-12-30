import { formatBaht } from "@/lib/format-money"
import { cn } from "@/lib/utils"

type Props = {
  /** ไม่มี = ยังโหลดไม่ได้ */
  totals: { received: string; refunded: string } | undefined
  /** ยอดที่แสดงอาจเป็นของตัวกรองก่อนหน้า */
  isLoading: boolean
}

export function PaymentTotals({ totals, isLoading }: Props) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
      <dl
        aria-busy={isLoading}
        className={cn("flex flex-wrap gap-x-6 gap-y-1 tabular-nums", isLoading && "opacity-60")}
      >
        <div className="flex items-baseline gap-2">
          <dt>ยอดรับ</dt>
          <dd className="text-lg font-semibold">{totals ? formatBaht(totals.received) : "–"}</dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt>ยอดคืน</dt>
          <dd className="text-lg font-semibold">{totals ? formatBaht(totals.refunded) : "–"}</dd>
        </div>
      </dl>
      <p className="text-muted-foreground-strong">
        รวมทุกหน้าของผลที่กรอง นับเฉพาะรายการที่ยืนยันแล้ว ไม่นับสลิปที่รอตรวจ สลิปที่ไม่ผ่าน และรายการที่ยกเลิก
      </p>
    </div>
  )
}
