import axios from "axios"
import isEqual from "lodash/isEqual"

import { handleError } from "@/lib/handle-error"

import type { FormIssue } from "./order-form.schema"
import type { OrderStepId } from "./order-form.values"
import { orderResponse } from "./order.response"
import type { OrderType } from "./order.types"

export const getRefusedItems = (error: unknown): OrderType.RefusedItem[] =>
  axios.isAxiosError(error)
    ? (orderResponse.refused.safeParse(error.response?.data).data?.data.items ?? [])
    : []

type FormIssueResponse = { field: string; message: string }

type ServerIssue = FormIssue & { step: OrderStepId }

const FIELDS: Record<string, Omit<ServerIssue, "message">> = {
  customerId: { step: "customer", path: "customerId" },
  customerName: { step: "customer", path: "walkInName" },
  customerPhone: { step: "customer", path: "walkInPhone" },
  channel: { step: "customer", path: "channel" },
  allergyNote: { step: "customer", path: "allergyNote" },
  items: { step: "items", path: "items" },
  instructions: { step: "items", path: "instructions" },
  dueAt: { step: "fulfillment", path: "dueDay" },
  fulfillment: { step: "fulfillment", path: "fulfillment" },
  recipientName: { step: "fulfillment", path: "address" },
  recipientPhone: { step: "fulfillment", path: "address" },
  address: { step: "fulfillment", path: "address" },
  postalCode: { step: "fulfillment", path: "address" },
  deliveryFee: { step: "fulfillment", path: "deliveryFee" },
  discount: { step: "review", path: "discount" },
  discountReason: { step: "review", path: "discountReason" },
  payment: { step: "review", path: "paymentChoice" },
  "payment.method": { step: "review", path: "paymentMethod" },
  "payment.amount": { step: "review", path: "depositAmount" },
  "payment.slipPath": { step: "review", path: "paymentSlip" },
  "payment.reason": { step: "review", path: "paymentReason" },
}

/** ช่องที่ API บอกว่าผิด ช่องที่ไม่มีในฟอร์มถูกข้าม ผู้เรียกต้องแสดงข้อความรวมเมื่อได้ผลว่าง */
export const getServerIssues = (error: unknown): ServerIssue[] => {
  if (!axios.isAxiosError<{ errors?: FormIssueResponse[] }>(error)) return []
  // การสร้างและแก้ออเดอร์ตอบ 404 กรณีเดียว คือลูกค้าถูกลบไปแล้ว
  if (error.response?.status === 404) {
    return [{ ...FIELDS.customerId, message: handleError(error) }]
  }
  return (error.response?.data?.errors ?? []).flatMap(({ field, message }) => {
    if (/^items\.\d+\.quantity$/.test(field)) return [{ step: "items", path: field, message }]
    const target = FIELDS[field] ?? FIELDS[field.split(".")[0]]
    return target ? [{ ...target, message }] : []
  })
}

/**
 * API คืนออเดอร์เดิมเมื่อ requestId ซ้ำโดยไม่เทียบเนื้อหา
 * ถ้าแก้เนื้อหาหลังจากครั้งที่ไม่รู้ผล สิ่งที่แก้จึงไม่ถูกบันทึก
 */
export const isEditLost = (
  isNew: boolean,
  sent: OrderType.CreateBody,
  uncertain: OrderType.CreateBody[],
) => !isNew && uncertain.some((body) => !isEqual(body, sent))
