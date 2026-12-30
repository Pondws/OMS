"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import isEqual from "lodash/isEqual"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { customerQueries } from "@/features/customer"
import { useObjectUrls } from "@/hooks/use-object-urls"
import { handleError, isNotFoundError } from "@/lib/handle-error"

import { getRefusedItems, getServerIssues } from "./order-form.errors"
import { applyRefusals } from "./order-form.items"
import { findInvalidStep, orderFormResolver, type OrderFormContext } from "./order-form.schema"
import { getCurrentAddress, type OrderFormValues, type OrderStepId } from "./order-form.values"
import { useOrderSteps } from "./use-order-steps"
import { useUndoToasts } from "./use-undo-toasts"

type Options = OrderFormContext & {
  getInitialValues: () => OrderFormValues
  firstStep: OrderStepId
}

/** ส่วนของฟอร์มออเดอร์ที่การสร้างและการแก้ไขใช้ร่วมกัน */
export function useOrderForm({ getInitialValues, firstStep, canReceiveLess, saved }: Options) {
  const createPreview = useObjectUrls()
  const { showUndo, dismissUndo } = useUndoToasts()
  const [initialValues] = useState(getInitialValues)
  const context: OrderFormContext = { canReceiveLess, saved }
  const form = useForm<OrderFormValues, OrderFormContext>({
    context,
    resolver: orderFormResolver,
    defaultValues: initialValues,
    mode: "onTouched",
  })
  const values = useWatch({ control: form.control }) as OrderFormValues
  const steps = useOrderSteps(form, context, firstStep)

  const isRegistered = values.customerType === "CUSTOMER"
  const customer = useQuery({
    ...customerQueries.detail(values.customerId),
    enabled: isRegistered && !!values.customerId,
  })
  // ลูกค้าที่เพิ่งถูกลบยังอยู่ใน cache และข้อมูลที่โหลดไว้ยังอยู่แม้เปลี่ยนเป็นลูกค้าหน้าร้าน
  const chosenCustomer =
    isRegistered && !isNotFoundError(customer.error) ? customer.data : undefined

  const getContact = () => {
    if (!isRegistered) {
      return { name: values.walkInName.trim() || "ลูกค้าหน้าร้าน", phone: values.walkInPhone }
    }
    // ไม่ได้เปลี่ยนลูกค้า ออเดอร์จะเก็บชื่อและเบอร์ตอนสั่งไว้ตามเดิม
    if (saved?.customer && saved.customer.id === values.customerId) return saved.customer
    return { name: chosenCustomer?.name ?? null, phone: customer.data?.phone }
  }

  const next = () => {
    // ต้องเห็นการแพ้อาหารของลูกค้าก่อนไปต่อ
    if (isRegistered && values.customerId && !chosenCustomer) {
      void steps.showIssues("customer", [
        { path: "customerId", message: "ยังไม่มีข้อมูลลูกค้า กรุณาลองโหลดใหม่หรือเลือกลูกค้าอื่น" },
      ])
      return false
    }
    if (steps.step === "review") return true
    void steps.goNext()
    return false
  }

  /** ค่าที่พร้อมส่ง null = ยังส่งไม่ได้ และพาไปช่องที่ต้องแก้แล้ว */
  const prepare = () => {
    const latest = form.getValues()
    const invalidStep = findInvalidStep(latest, Date.now(), context)
    if (invalidStep) {
      void steps.showIssues(invalidStep)
      return null
    }
    dismissUndo()
    return {
      values: latest,
      address: getCurrentAddress(chosenCustomer?.addresses ?? [], latest.address),
    }
  }

  /** พาไปช่องที่ API ไม่รับ ค่าที่กรอกอยู่ครบ */
  const showRefusal = (error: unknown) => {
    const refused = getRefusedItems(error)
    const issues = getServerIssues(error)
    if (refused.length > 0) {
      form.setValue("items", applyRefusals(form.getValues("items"), refused))
      void steps.showIssues("items")
    } else if (issues.length > 0) {
      const [{ step: target }] = issues
      // ลูกค้าอาจเพิ่งถูกลบ ข้อมูลที่แสดงอยู่จึงเก่าแล้ว
      if (target === "customer" && isRegistered) void customer.refetch()
      void steps.showIssues(
        target,
        issues.filter((issue) => issue.step === target),
      )
    }
    toast.error(handleError(error))
  }

  return {
    form,
    values,
    saved,
    customer,
    chosenCustomer,
    contact: getContact(),
    steps,
    isChanged: !isEqual(values, initialValues),
    createPreview,
    showUndo,
    dismissUndo,
    next,
    prepare,
    showRefusal,
  }
}

export type OrderFormState = ReturnType<typeof useOrderForm>
