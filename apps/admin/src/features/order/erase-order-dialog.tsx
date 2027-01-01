"use client"

import { useId, useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { DeleteDialog } from "@/components/shared/delete-dialog"
import { Button } from "@/components/ui/button"
import { describeOpenMoney } from "@/features/customer"
import { handleError } from "@/lib/handle-error"
import { formatOrderNumber } from "@/lib/order-ref"

import { eraseOrderMutation } from "./order.queries"
import type { OrderType } from "./order.types"

const ERASE_TEXT = "ล้างข้อมูลส่วนตัว"

type Props = {
  order: OrderType.Detail
  /** ได้โฟกัสหลังล้างเสร็จ เพราะปุ่มหายไป */
  getCard: () => HTMLElement | null
}

export function EraseOrder({ order, getCard }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const reasonId = useId()
  const erase = useMutation(eraseOrderMutation(useQueryClient(), order.id))
  const { personalData } = order

  return (
    <>
      {personalData && (
        <div className="mt-4 space-y-1">
          <Button
            ref={buttonRef}
            variant="outline"
            disabled={!personalData.canErase}
            aria-describedby={personalData.canErase ? undefined : reasonId}
            onClick={() => {
              erase.reset()
              setIsOpen(true)
            }}
          >
            {ERASE_TEXT}
          </Button>
          {!personalData.canErase && (
            <p id={reasonId} className="text-xs text-muted-foreground-strong">
              ต้องให้ผู้จัดการหรือแอดมินล้างข้อมูล
            </p>
          )}
        </div>
      )}
      {/* อยู่ต่อแม้ปุ่มหายไป เพราะถ้าหมดเวลาทั้งที่ล้างแล้ว ต้องยังเห็นข้อความและกดซ้ำได้ */}
      <EraseOrderDialog
        order={order}
        erase={erase}
        open={isOpen}
        onClose={() => setIsOpen(false)}
        getReturnFocus={() => (erase.isSuccess ? getCard() : (buttonRef.current ?? getCard()))}
      />
    </>
  )
}

type DialogProps = {
  order: Pick<OrderType.Detail, "number" | "money">
  erase: ReturnType<typeof useMutation<void, Error, OrderType.EraseBody>>
  open: boolean
  onClose: () => void
  getReturnFocus: () => HTMLElement | null
}

function EraseOrderDialog({ order, erase, open, onClose, getReturnFocus }: DialogProps) {
  const openMoney = describeOpenMoney(order.money)

  const confirm = () =>
    erase.mutate(
      { isOpenMoneyShown: openMoney.length > 0 },
      {
        onSuccess: () => {
          toast.success("ล้างข้อมูลส่วนตัวแล้ว")
          onClose()
        },
      },
    )

  return (
    <DeleteDialog
      open={open}
      title={`ล้างข้อมูลส่วนตัวในออเดอร์ ${formatOrderNumber(order.number)} หรือไม่`}
      description="ชื่อ เบอร์ ที่อยู่ การแพ้อาหาร คำขอพิเศษ บันทึกภายใน และเหตุผลที่เลื่อนนัดจะถูกล้าง กู้คืนไม่ได้ ส่วนยอดเงิน สลิปโอนเงิน รายละเอียดสินค้า รูปตัวอย่างเค้ก และเหตุผลอื่นที่บันทึกไว้ยังเก็บเป็นหลักฐาน"
      error={erase.error ? handleError(erase.error) : undefined}
      isPending={erase.isPending}
      deleteText={ERASE_TEXT}
      onDelete={confirm}
      onClose={onClose}
      getReturnFocus={getReturnFocus}
    >
      {openMoney.length > 0 && (
        <div role="status" className="text-sm">
          {openMoney.map((text) => (
            <p key={text} className="font-semibold text-warning tabular-nums">
              {text}
            </p>
          ))}
          <p>ล้างแล้วจะติดต่อลูกค้าเรื่องเงินไม่ได้อีก</p>
        </div>
      )}
    </DeleteDialog>
  )
}
