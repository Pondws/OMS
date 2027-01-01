"use client"

import type { ReactNode } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"

import { BackButton } from "@/components/shared/back-button"
import { CardBody } from "@/components/shared/card-body"
import { FormPage } from "@/components/shared/form-page"
import { OldDataNotice } from "@/components/shared/old-data-notice"
import { Button } from "@/components/ui/button"
import { isShowingOldData } from "@/lib/old-data"

import { OrderAllergies } from "./order-allergies"
import { OrderCustomerStep } from "./order-customer-step"
import { OrderFormSummary } from "./order-form-summary"
import { ORDER_STEPS } from "./order-form.values"
import { OrderFulfillmentStep } from "./order-fulfillment-step"
import { OrderItemsStep } from "./order-items-step"
import { OrderReviewStep } from "./order-review-step"
import { OrderStepNav } from "./order-step-nav"
import type { OrderFormState } from "./use-order-form"

type Props = {
  title: string
  navLabel: string
  reviewTitle?: string
  state: OrderFormState
  /** กำลังส่งหรือยังไม่รู้ผล ค่าต้องไม่ต่างจากที่ส่งไปแล้ว */
  isLocked: boolean
  onBack: () => void
  notice: ReactNode
  payment: ReactNode
  /** แสดงใต้ขั้นปัจจุบัน เมื่อยังไม่รู้ผลของการส่ง */
  unknownNotice: ReactNode
  submitButton: ReactNode
  onNext: () => void
  /** เงินที่รับไปแล้วของออเดอร์เดิม */
  netReceived?: string
  children: ReactNode
}

export function OrderFormLayout({
  title,
  navLabel,
  reviewTitle,
  state,
  isLocked,
  onBack,
  notice,
  payment,
  unknownNotice,
  submitButton,
  onNext,
  netReceived,
  children,
}: Props) {
  const { form, values, saved, customer, chosenCustomer, contact, createPreview, showUndo } = state
  const { step, hasReviewed, containerRef, headingRef, goTo } = state.steps
  const steps = ORDER_STEPS.map((item) => ({
    ...item,
    title: item.id === "review" ? (reviewTitle ?? item.title) : item.title,
  }))
  const stepIndex = steps.findIndex(({ id }) => id === step)
  const stepProps = { form, values, customer, saved }

  return (
    <FormPage title={title} actions={<BackButton onClick={onBack} />}>
      {notice}
      <OrderStepNav
        label={navLabel}
        steps={steps}
        current={step}
        hasReviewed={hasReviewed}
        disabled={isLocked}
        onSelect={goTo}
      />

      {/* เช็กพื้นที่จริงด้วย เพราะ lg: ไม่เปลี่ยนตามขนาดตัวอักษรของหน้า */}
      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-4 lg:@2xl:grid-cols-3">
          <div ref={containerRef} className="min-w-0 space-y-4 lg:@2xl:col-span-2">
            {chosenCustomer && isShowingOldData(customer) && (
              <OldDataNotice
                description="ข้อมูลด้านล่างอาจไม่ใช่ล่าสุด รวมถึงการแพ้อาหาร"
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
                  {steps[stepIndex].title}
                </span>
              }
            >
              {step === "customer" && <OrderCustomerStep {...stepProps} />}
              {step === "items" && (
                <OrderItemsStep {...stepProps} createPreview={createPreview} showUndo={showUndo} />
              )}
              {step === "fulfillment" && <OrderFulfillmentStep {...stepProps} />}
              {step === "review" && (
                <OrderReviewStep {...stepProps} contact={contact} isLocked={isLocked} onEdit={goTo}>
                  {payment}
                </OrderReviewStep>
              )}
            </CardBody>

            {unknownNotice}

            <div className="flex flex-wrap justify-between gap-3">
              <Button
                variant="outline"
                disabled={stepIndex === 0 || isLocked}
                onClick={() => goTo(steps[stepIndex - 1].id)}
              >
                <ArrowLeft />
                ขั้นก่อนหน้า
              </Button>
              {step === "review" ? (
                submitButton
              ) : (
                <Button onClick={onNext}>
                  {hasReviewed ? "กลับไปตรวจสอบ" : "ถัดไป"}
                  <ArrowRight />
                </Button>
              )}
            </div>
          </div>

          <aside aria-label="สรุปออเดอร์" className="lg:@2xl:sticky lg:@2xl:top-18">
            <OrderFormSummary
              values={values}
              customerName={contact.name}
              netReceived={netReceived}
            />
          </aside>
        </div>
      </div>

      {children}
    </FormPage>
  )
}
