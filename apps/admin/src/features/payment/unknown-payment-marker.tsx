import { CircleHelp } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatBaht } from "@/lib/format-money"

import { FORGET_TEXT, METHOD_TEXT, RESEND_REFUSED_TEXT } from "./payment.const"
import type { PaymentType } from "./payment.types"

type Props = {
  title: string
  body: { method: PaymentType.Method; amount: string }
  isSending: boolean
  /** เหตุผลที่ส่งซ้ำแล้วถูกปฏิเสธ */
  error?: string
  onResend: () => void
  /** มีค่าเมื่อเลิกติดตามได้ */
  onForget?: () => void
}

/** อยู่ในรายการเงินจนกว่าจะรู้ผล แม้ปิดกล่องไปแล้ว */
export function UnknownPaymentMarker({ title, body, isSending, error, onResend, onForget }: Props) {
  const name = `${title} ${formatBaht(body.amount)} · ${METHOD_TEXT[body.method]}`

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning bg-warning-soft p-4 text-sm"
    >
      <div className="min-w-0 flex-1 basis-60 space-y-1">
        <p className="flex items-center gap-2 font-semibold text-warning">
          <CircleHelp className="size-4 shrink-0" aria-hidden />
          ยังไม่รู้ผล
        </p>
        <p className="font-medium">{name}</p>
        {error ? (
          <>
            <p className="text-destructive">ส่งซ้ำไม่ผ่าน: {error}</p>
            <p>{RESEND_REFUSED_TEXT}</p>
          </>
        ) : (
          <p>อาจบันทึกไปแล้ว กดส่งอีกครั้งเพื่อตรวจสอบ จะไม่เกิดรายการซ้ำ</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {onForget && (
          <Button variant="outline" aria-label={`${FORGET_TEXT} ${name}`} onClick={onForget}>
            {FORGET_TEXT}
          </Button>
        )}
        <Button
          variant="outline"
          disabled={isSending}
          aria-label={`ส่งอีกครั้ง ${name}`}
          onClick={onResend}
        >
          {isSending ? "กำลังส่ง..." : "ส่งอีกครั้ง"}
        </Button>
      </div>
    </div>
  )
}
