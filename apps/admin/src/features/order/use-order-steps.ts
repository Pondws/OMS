"use client"

import { useRef, useState } from "react"

import { useFocusInvalid } from "@/hooks/use-focus-invalid"

import { getNextStep, getStepIssues, STEP_FIELDS, type FormIssue } from "./order-form.schema"
import type { OrderStepProps } from "./order-form.types"
import type { OrderFormValues, OrderStepId } from "./order-form.values"

/** ขั้นปัจจุบันของฟอร์ม และการพาโฟกัสไปช่องแรกที่ผิดหรือหัวข้อของขั้นใหม่ */
export function useOrderSteps(form: OrderStepProps["form"], canReceiveLess: boolean) {
  const [step, setStep] = useState<OrderStepId>("customer")
  const [hasReviewed, setHasReviewed] = useState(false)
  const headingRef = useRef<HTMLSpanElement>(null)
  const { ref: containerRef, focusInvalid } = useFocusInvalid<HTMLDivElement>(headingRef)

  const goTo = (next: OrderStepId) => {
    setStep(next)
    if (next === "review") setHasReviewed(true)
    focusInvalid()
  }

  /** `extra` คือปัญหาที่รู้จากนอกฟอร์ม เช่น API ตอบว่าผิด */
  const showIssues = async (target: OrderStepId, extra: FormIssue[] = []) => {
    await form.trigger([...STEP_FIELDS[target]])
    for (const { path, message } of extra) {
      form.setError(path as keyof OrderFormValues, { type: "server", message })
    }
    goTo(target)
  }

  const goNext = () => {
    const values = form.getValues()
    const now = Date.now()
    if (getStepIssues(step, values, now, canReceiveLess).length > 0) return showIssues(step)

    const next = getNextStep(step, values, now, hasReviewed)
    // กลับมาแก้แล้วขั้นอื่นใช้ไม่ได้ ต้องบอกด้วยว่าช่องไหน
    return hasReviewed && next !== "review" ? showIssues(next) : goTo(next)
  }

  return { step, hasReviewed, containerRef, headingRef, goTo, goNext, showIssues }
}
