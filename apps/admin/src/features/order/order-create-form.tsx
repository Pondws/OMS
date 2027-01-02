"use client"

import { toast } from "sonner"

import { LeaveDialog } from "@/components/shared/leave-dialog"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { PAYMENT_FEATURE, useSlipUpload } from "@/features/payment"
import { useLeaveGuard } from "@/hooks/use-leave-guard"
import { useListPath } from "@/hooks/use-list-path"
import { useCan } from "@/hooks/use-me"
import { formatOrderNumber, getOrderPath } from "@/lib/order-ref"

import { OrderFormLayout } from "./order-form-layout"
import { buildOrderPayload } from "./order-form.payload"
import { getInitialValues } from "./order-form.values"
import { OrderPaymentFields } from "./order-payment-fields"
import { ORDER } from "./order.const"
import { UnknownResultNotice } from "./unknown-result-notice"
import { useOrderForm } from "./use-order-form"
import { useSubmitOrder } from "./use-submit-order"

/** `customerId` คือลูกค้าที่เลือกให้ก่อน เมื่อมาจากหน้าลูกค้า */
export function OrderCreateForm({ customerId }: { customerId?: string }) {
  const canEdit = useCan(ORDER.feature, "edit")
  const canReceiveLess = useCan(PAYMENT_FEATURE, "manage")
  const state = useOrderForm({
    getInitialValues: () => getInitialValues(customerId),
    firstStep: "customer",
    canReceiveLess,
  })
  const { form, values } = state
  // อยู่ที่นี่เพราะผลอัปโหลดต้องไม่หาย เมื่อย้อนไปขั้นอื่นระหว่างรอ
  const slipUpload = useSlipUpload((slip) => {
    form.setValue("paymentSlip", slip)
    form.clearErrors("paymentSlip")
  })

  const {
    requestId,
    send,
    resend,
    unlock,
    isUnknown,
    unknownCount,
    isSending,
    isDone: isCreated,
    mayExist,
  } = useSubmitOrder({
    onCreated: ({ id, number }, hasLostEdit) => {
      if (hasLostEdit) {
        toast.warning(
          `ออเดอร์ ${formatOrderNumber(number)} ถูกสร้างไปตั้งแต่ครั้งก่อนแล้ว สิ่งที่แก้หลังจากนั้นไม่ได้บันทึก กรุณาตรวจรายละเอียด`,
          { duration: Infinity, closeButton: true },
        )
      } else {
        toast.success(`สร้างออเดอร์ ${formatOrderNumber(number)} แล้ว`)
      }
      guard.leaveSaved(getOrderPath(id))
    },
    onRefused: state.showRefusal,
  })
  const isLocked = isSending || isUnknown

  // สร้างแล้วไม่มีอะไรจะหาย แม้หน้าออเดอร์ยังเปิดไม่เสร็จ
  const isDirty = !isCreated && state.isChanged
  const listPath = useListPath(ORDER.path.list)
  const guard = useLeaveGuard(isDirty, listPath)

  const next = () => {
    if (!state.next() || !canEdit || isLocked || slipUpload.isPending) return
    const ready = state.prepare()
    if (ready) send(buildOrderPayload(ready.values, { requestId, address: ready.address }))
  }

  return (
    <OrderFormLayout
      title={ORDER.text("create")}
      navLabel="ขั้นตอนการสร้างออเดอร์"
      state={state}
      isLocked={isLocked}
      onBack={() => guard.requestLeave(listPath)}
      onNext={next}
      notice={!canEdit && <ViewOnlyNotice hasUnsaved={isDirty} />}
      payment={
        <OrderPaymentFields
          form={form}
          values={values}
          slipUpload={slipUpload}
          canReceiveLess={canReceiveLess}
          isLocked={isLocked}
        />
      }
      unknownNotice={
        isUnknown && (
          <UnknownResultNotice
            title="ยังไม่รู้ว่าสร้างออเดอร์สำเร็จหรือไม่"
            isSending={isSending}
            attempts={unknownCount}
            onResend={resend}
            onEdit={unlock}
          >
            <p>กดส่งอีกครั้งเพื่อตรวจสอบ ถ้าครั้งก่อนสำเร็จแล้วจะไม่เกิดออเดอร์ซ้ำ</p>
            <p>ถ้าแก้ไขก่อนส่งและครั้งก่อนสำเร็จแล้ว สิ่งที่แก้จะไม่ถูกบันทึก</p>
          </UnknownResultNotice>
        )
      }
      submitButton={
        <Button disabled={!canEdit || isLocked || slipUpload.isPending} onClick={next}>
          {isSending
            ? "กำลังสร้างออเดอร์..."
            : slipUpload.isPending
              ? "กำลังอัปโหลดสลิป..."
              : ORDER.text("create")}
        </Button>
      }
    >
      <LeaveDialog
        open={guard.isAsking && !isCreated}
        description={
          mayExist
            ? "ออเดอร์นี้อาจถูกสร้างไปแล้ว ตรวจในรายการออเดอร์ก่อนสร้างใหม่ จะได้ไม่ซ้ำ"
            : "ข้อมูลออเดอร์ที่กรอกไว้จะหายไป"
        }
        onStay={guard.stay}
        onLeave={guard.leave}
      />
    </OrderFormLayout>
  )
}
