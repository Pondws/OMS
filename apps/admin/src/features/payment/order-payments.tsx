"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { CardBody } from "@/components/shared/card-body"
import { LeaveDialog } from "@/components/shared/leave-dialog"
import { Button } from "@/components/ui/button"
import { useLeaveGuard } from "@/hooks/use-leave-guard"
import { useMe } from "@/hooks/use-me"
import { formatBaht } from "@/lib/format-money"
import { MODULE_PAGES } from "@/lib/module-pages"

import { CheckSlipSheet } from "./check-slip-sheet"
import { PaymentList } from "./payment-list"
import { paymentMutations } from "./payment.queries"
import type { PaymentType } from "./payment.types"
import { pendingReceipt, pendingRefund } from "./pending-payment"
import { ReceivePaymentSheet } from "./receive-payment-sheet"
import { RefundSheet } from "./refund-sheet"
import { UnknownPaymentMarker } from "./unknown-payment-marker"
import { usePaymentAttempt } from "./use-payment-attempt"
import { VoidPaymentSheet } from "./void-payment-sheet"

type Dialog = { type: "check" | "void"; paymentId: string }

type Props = {
  orderId: string
  /** เช่น "ออเดอร์ #1042" */
  orderName: string
  money: PaymentType.OrderMoney
  payments: PaymentType.Payment[]
  isCompleted: boolean
  onImageError: () => void
}

/** รายการเงินของออเดอร์หนึ่ง พร้อมกล่องรับเงิน ตรวจสลิป คืนเงิน และยกเลิกรายการ */
export function OrderPayments({
  orderId,
  orderName,
  money,
  payments,
  isCompleted,
  onImageError,
}: Props) {
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  /** key ของกล่อง เปลี่ยนทุกครั้งที่เปิด ค่าที่กรอกครั้งก่อนจึงไม่ติดมา */
  const [openCount, setOpenCount] = useState(0)

  const mutations = paymentMutations(useQueryClient())
  const owner = { userId: useMe().data?.id ?? "", orderId }
  const receive = usePaymentAttempt(
    mutations.receive,
    pendingReceipt(owner),
    ({ amount, status }) => {
      toast.success(
        status === "PENDING"
          ? `บันทึกเงินโอน ${formatBaht(amount)} แล้ว รอตรวจสลิป`
          : `รับเงิน ${formatBaht(amount)} แล้ว`,
      )
    },
  )
  const refund = usePaymentAttempt(mutations.refund, pendingRefund(owner), ({ amount }) => {
    toast.success(`บันทึกคืนเงิน ${formatBaht(amount)} แล้ว`)
  })
  // ปิดแท็บหรือออกจากระบบแล้วส่งซ้ำเพื่อตรวจผลไม่ได้อีก
  const guard = useLeaveGuard(receive.isUnresolved || refund.isUnresolved, MODULE_PAGES.order.path)

  const show = (next: Dialog) => {
    setDialog(next)
    setOpenCount((count) => count + 1)
    setIsOpen(true)
  }
  const sheetProps = { open: isOpen, onClose: () => setIsOpen(false) }
  const orderProps = { orderId, orderName, money }
  // หาใหม่จากข้อมูลล่าสุดเสมอ เพราะคนอื่นอาจตรวจรายการนี้ไประหว่างที่กล่องเปิดอยู่
  const chosen = dialog ? payments.find(({ id }) => id === dialog.paymentId) : undefined

  return (
    <CardBody
      title="รายการเงิน"
      action={
        <div className="flex flex-wrap gap-2">
          {money.actions.includes("REFUND") && (
            <Button variant="outline" disabled={refund.unknownBody !== null} onClick={refund.open}>
              คืนเงิน
            </Button>
          )}
          {money.actions.includes("RECEIVE") && (
            <Button
              variant="outline"
              disabled={receive.unknownBody !== null}
              onClick={receive.open}
            >
              รับเงิน
            </Button>
          )}
        </div>
      }
    >
      {receive.unknownBody && (
        <UnknownPaymentMarker
          title="รับเงิน"
          body={receive.unknownBody}
          isSending={receive.isSending}
          error={receive.error}
          onResend={receive.resend}
          onForget={receive.forget}
        />
      )}
      {refund.unknownBody && (
        <UnknownPaymentMarker
          title="คืนเงิน"
          body={refund.unknownBody}
          isSending={refund.isSending}
          error={refund.error}
          onResend={refund.resend}
          onForget={refund.forget}
        />
      )}
      {payments.length === 0 ? (
        <p className="text-sm text-muted-foreground-strong">ยังไม่มีรายการเงิน</p>
      ) : (
        <PaymentList
          payments={payments}
          onCheck={({ id }) => show({ type: "check", paymentId: id })}
          onVoid={({ id }) => show({ type: "void", paymentId: id })}
          onImageError={onImageError}
        />
      )}

      {receive.requestId && (
        <ReceivePaymentSheet key={receive.requestId} attempt={receive} {...orderProps} />
      )}
      {refund.requestId && (
        <RefundSheet
          key={refund.requestId}
          attempt={refund}
          isCompleted={isCompleted}
          {...orderProps}
        />
      )}
      {dialog?.type === "check" && chosen && (
        <CheckSlipSheet
          key={openCount}
          {...sheetProps}
          payment={chosen}
          orderName={orderName}
          outstanding={money.outstanding}
          onImageError={onImageError}
        />
      )}
      {dialog?.type === "void" && chosen && (
        <VoidPaymentSheet key={openCount} {...sheetProps} payment={chosen} />
      )}

      <LeaveDialog
        open={guard.isAsking}
        title="ออกทั้งที่ยังไม่รู้ผลหรือไม่"
        description="รายการเงินล่าสุดอาจบันทึกไปแล้ว กลับมาที่ออเดอร์นี้ในแท็บเดิมแล้วส่งซ้ำเพื่อตรวจสอบได้ แต่ถ้าปิดแท็บหรือออกจากระบบ ต้องดูในรายการเงินก่อนบันทึกใหม่"
        stayText="อยู่หน้านี้"
        leaveText="ออกจากหน้านี้"
        onStay={guard.stay}
        onLeave={guard.leave}
      />
    </CardBody>
  )
}
