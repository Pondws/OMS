"use client"

import { useState } from "react"

import { CardBody } from "@/components/shared/card-body"
import { Button } from "@/components/ui/button"

import { CheckSlipSheet } from "./check-slip-sheet"
import { PaymentList } from "./payment-list"
import type { PaymentType } from "./payment.types"
import { ReceivePaymentSheet } from "./receive-payment-sheet"
import { RefundSheet } from "./refund-sheet"
import { VoidPaymentSheet } from "./void-payment-sheet"

type Dialog = { type: "receive" | "refund" } | { type: "check" | "void"; paymentId: string }

type Props = {
  orderId: string
  /** เช่น "ออเดอร์ #1042" */
  orderName: string
  money: PaymentType.OrderMoney
  payments: PaymentType.Payment[]
  onImageError: () => void
}

/** รายการเงินของออเดอร์หนึ่ง พร้อมกล่องรับเงิน ตรวจสลิป คืนเงิน และยกเลิกรายการ */
export function OrderPayments({ orderId, orderName, money, payments, onImageError }: Props) {
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  /** key ของกล่อง เปลี่ยนทุกครั้งที่เปิด ค่าที่กรอกและ requestId ของครั้งก่อนจึงไม่ติดมา */
  const [openCount, setOpenCount] = useState(0)

  const show = (next: Dialog) => {
    setDialog(next)
    setOpenCount((count) => count + 1)
    setIsOpen(true)
  }
  const sheetProps = { open: isOpen, onClose: () => setIsOpen(false) }
  const orderProps = { orderId, orderName, money }
  // หาใหม่จากข้อมูลล่าสุดเสมอ เพราะคนอื่นอาจตรวจรายการนี้ไประหว่างที่กล่องเปิดอยู่
  const chosen =
    dialog && "paymentId" in dialog ? payments.find(({ id }) => id === dialog.paymentId) : undefined

  return (
    <CardBody
      title="รายการเงิน"
      action={
        <div className="flex flex-wrap gap-2">
          {money.actions.includes("REFUND") && (
            <Button variant="outline" onClick={() => show({ type: "refund" })}>
              คืนเงิน
            </Button>
          )}
          {money.actions.includes("RECEIVE") && (
            <Button onClick={() => show({ type: "receive" })}>รับเงิน</Button>
          )}
        </div>
      }
    >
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

      {dialog?.type === "receive" && (
        <ReceivePaymentSheet key={openCount} {...sheetProps} {...orderProps} />
      )}
      {dialog?.type === "refund" && <RefundSheet key={openCount} {...sheetProps} {...orderProps} />}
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
    </CardBody>
  )
}
