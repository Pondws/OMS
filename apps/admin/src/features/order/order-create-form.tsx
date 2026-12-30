"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import isEqual from "lodash/isEqual"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { CardBody } from "@/components/shared/card-body"
import { FormPage } from "@/components/shared/form-page"
import { LeaveDialog } from "@/components/shared/leave-dialog"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { customerQueries } from "@/features/customer"
import { PAYMENT_FEATURE, useSlipUpload } from "@/features/payment"
import { useLeaveGuard } from "@/hooks/use-leave-guard"
import { useCan } from "@/hooks/use-me"
import { useObjectUrls } from "@/hooks/use-object-urls"
import { handleError, isNotFoundError } from "@/lib/handle-error"

import { OldDataNotice } from "./old-data-notice"
import { OrderAllergies } from "./order-allergies"
import { OrderCustomerStep } from "./order-customer-step"
import { OrderFormSummary } from "./order-form-summary"
import { getRefusedItems, getServerIssues } from "./order-form.errors"
import { applyRefusals } from "./order-form.items"
import { buildOrderPayload } from "./order-form.payload"
import { findInvalidStep, orderFormResolver, type OrderFormContext } from "./order-form.schema"
import {
  getCurrentAddress,
  getInitialValues,
  ORDER_STEPS,
  type OrderFormValues,
} from "./order-form.values"
import { OrderFulfillmentStep } from "./order-fulfillment-step"
import { OrderItemsStep } from "./order-items-step"
import { OrderReviewStep } from "./order-review-step"
import { OrderStepNav } from "./order-step-nav"
import { formatOrderNumber, ORDER } from "./order.const"
import { isShowingOldData } from "./order.queries"
import { UnknownResultNotice } from "./unknown-result-notice"
import { useOrderSteps } from "./use-order-steps"
import { useSubmitOrder } from "./use-submit-order"
import { useUndoToasts } from "./use-undo-toasts"

/** `customerId` คือลูกค้าที่เลือกให้ก่อน เมื่อมาจากหน้าลูกค้า */
export function OrderCreateForm({ customerId }: { customerId?: string }) {
  const router = useRouter()
  const canEdit = useCan(ORDER.feature, "edit")
  const canReceiveLess = useCan(PAYMENT_FEATURE, "manage")
  const createPreview = useObjectUrls()
  const { showUndo, dismissUndo } = useUndoToasts()
  const [initialValues] = useState(() => getInitialValues(customerId))
  const form = useForm<OrderFormValues, OrderFormContext>({
    context: { canReceiveLess },
    resolver: orderFormResolver,
    defaultValues: initialValues,
    mode: "onTouched",
  })
  const values = useWatch({ control: form.control }) as OrderFormValues
  const { step, hasReviewed, containerRef, headingRef, goTo, goNext, showIssues } = useOrderSteps(
    form,
    canReceiveLess,
  )
  // อยู่ที่นี่เพราะผลอัปโหลดต้องไม่หาย เมื่อย้อนไปขั้นอื่นระหว่างรอ
  const slipUpload = useSlipUpload((slip) => {
    form.setValue("paymentSlip", slip)
    form.clearErrors("paymentSlip")
  })

  const isRegistered = values.customerType === "CUSTOMER"
  const customer = useQuery({
    ...customerQueries.detail(values.customerId),
    enabled: isRegistered && !!values.customerId,
  })
  // ลูกค้าที่เพิ่งถูกลบยังอยู่ใน cache และข้อมูลที่โหลดไว้ยังอยู่แม้เปลี่ยนเป็นลูกค้าหน้าร้าน
  const chosenCustomer =
    isRegistered && !isNotFoundError(customer.error) ? customer.data : undefined
  const customerName = isRegistered
    ? (chosenCustomer?.name ?? null)
    : values.walkInName.trim() || "ลูกค้าหน้าร้าน"

  const {
    requestId,
    send,
    resend,
    unlock,
    isUnknown,
    unknownCount,
    isSending,
    isCreated,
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
      router.replace(ORDER.path.edit(id))
    },
    onRefused: (error) => {
      const refused = getRefusedItems(error)
      const issues = getServerIssues(error)
      if (refused.length > 0) {
        form.setValue("items", applyRefusals(form.getValues("items"), refused))
        void showIssues("items")
      } else if (issues.length > 0) {
        const [{ step: target }] = issues
        // ลูกค้าอาจเพิ่งถูกลบ ข้อมูลที่แสดงอยู่จึงเก่าแล้ว
        if (target === "customer" && isRegistered) void customer.refetch()
        void showIssues(
          target,
          issues.filter((issue) => issue.step === target),
        )
      }
      toast.error(handleError(error))
    },
  })
  const isLocked = isSending || isUnknown

  // สร้างแล้วไม่มีอะไรจะหาย แม้หน้าออเดอร์ยังเปิดไม่เสร็จ
  const isDirty = !isCreated && !isEqual(values, initialValues)
  const guard = useLeaveGuard(isDirty, ORDER.path.list)

  const next = () => {
    // ต้องเห็นการแพ้อาหารของลูกค้าก่อนไปต่อ
    if (isRegistered && values.customerId && !chosenCustomer) {
      return showIssues("customer", [
        { path: "customerId", message: "ยังไม่มีข้อมูลลูกค้า กรุณาลองโหลดใหม่หรือเลือกลูกค้าอื่น" },
      ])
    }
    if (step !== "review") return goNext()
    if (!canEdit || isLocked || slipUpload.isPending) return

    const latest = form.getValues()
    const invalidStep = findInvalidStep(latest, Date.now(), canReceiveLess)
    if (invalidStep) return showIssues(invalidStep)
    const address = getCurrentAddress(chosenCustomer?.addresses ?? [], latest.address)
    dismissUndo()
    send(buildOrderPayload(latest, { requestId, address }))
  }

  const stepIndex = ORDER_STEPS.findIndex(({ id }) => id === step)
  const stepProps = { form, values, customer }

  return (
    <FormPage
      title={ORDER.text("create")}
      actions={
        <Button variant="outline" onClick={() => guard.requestLeave(ORDER.path.list)}>
          ยกเลิก
        </Button>
      }
    >
      {!canEdit && <ViewOnlyNotice hasUnsaved={isDirty} />}
      <OrderStepNav current={step} hasReviewed={hasReviewed} disabled={isLocked} onSelect={goTo} />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div ref={containerRef} className="min-w-0 space-y-4 lg:col-span-2">
          {chosenCustomer && isShowingOldData(customer) && (
            <OldDataNotice
              isLoading={customer.isFetching}
              onRetry={() => void customer.refetch()}
            />
          )}
          <OrderAllergies
            customerAllergies={chosenCustomer?.allergies}
            allergyNote={values.allergyNote.trim()}
          />

          <CardBody
            title={
              <span ref={headingRef} tabIndex={-1} className="scroll-mt-20 outline-none">
                {ORDER_STEPS[stepIndex].title}
              </span>
            }
          >
            {step === "customer" && <OrderCustomerStep {...stepProps} />}
            {step === "items" && (
              <OrderItemsStep {...stepProps} createPreview={createPreview} showUndo={showUndo} />
            )}
            {step === "fulfillment" && <OrderFulfillmentStep {...stepProps} />}
            {step === "review" && (
              <OrderReviewStep
                {...stepProps}
                customerName={customerName}
                isLocked={isLocked}
                slipUpload={slipUpload}
                canReceiveLess={canReceiveLess}
                onEdit={goTo}
              />
            )}
          </CardBody>

          {isUnknown && (
            <UnknownResultNotice
              isSending={isSending}
              attempts={unknownCount}
              onResend={resend}
              onEdit={unlock}
            />
          )}

          <div className="flex justify-between gap-3">
            <Button
              variant="outline"
              disabled={stepIndex === 0 || isLocked}
              onClick={() => goTo(ORDER_STEPS[stepIndex - 1].id)}
            >
              <ArrowLeft />
              ย้อนกลับ
            </Button>
            {step === "review" ? (
              <Button disabled={!canEdit || isLocked || slipUpload.isPending} onClick={next}>
                {isSending
                  ? "กำลังสร้างออเดอร์..."
                  : slipUpload.isPending
                    ? "กำลังอัปโหลดสลิป..."
                    : ORDER.text("create")}
              </Button>
            ) : (
              <Button onClick={next}>
                {hasReviewed ? "กลับไปตรวจสอบ" : "ถัดไป"}
                <ArrowRight />
              </Button>
            )}
          </div>
        </div>

        <aside aria-label="สรุปออเดอร์" className="lg:sticky lg:top-18">
          <OrderFormSummary values={values} customerName={customerName} />
        </aside>
      </div>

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
    </FormPage>
  )
}
