import { formatBaht } from "@/lib/format-money"
import { isMoney, satangToText, toSatang } from "@/lib/satang"
import { requiredTextSchema } from "@/lib/text-schema"

import { MAX_REASON_LENGTH } from "./payment.const"
import type { PaymentType } from "./payment.types"

const ZERO = BigInt(0)

export type SlipFile = {
  path: string
  /** ลิงก์ของไฟล์ในเครื่อง ใช้แสดงก่อนบันทึก */
  url: string
}

export type ReceiptValues = {
  method: PaymentType.Method | ""
  amount: string
  slip: SlipFile | null
  reason: string
}

export type ReceiptLimits = Pick<PaymentType.OrderMoney, "receivable" | "depositShortfall"> & {
  /** รับน้อยกว่ามัดจำขั้นต่ำได้เมื่อมีเหตุผล */
  canReceiveLess: boolean
}

export type RefundValues = Pick<ReceiptValues, "method" | "amount" | "reason">

export type FieldErrors<TValues> = Partial<Record<keyof TValues, string>>

const reasonSchema = requiredTextSchema("กรุณากรอกเหตุผล").max(
  MAX_REASON_LENGTH,
  `ยาวได้ไม่เกิน ${MAX_REASON_LENGTH} ตัวอักษร`,
)

export const checkReason = (reason: string) =>
  reasonSchema.safeParse(reason).error?.issues[0].message

/** ไม่ส่ง `max` = ไม่จำกัด */
export const checkAmount = (amount: string, max?: string) => {
  if (!amount.trim()) return "กรุณากรอกจำนวนเงิน"
  if (!isMoney(amount)) return "กรอกเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง"
  if (toSatang(amount) === ZERO) return "จำนวนเงินต้องมากกว่า 0"
  if (max !== undefined && toSatang(amount) > toSatang(max)) return `ต้องไม่เกิน ${formatBaht(max)}`
}

/** ตัดช่องที่ไม่มีปัญหาออก ผลว่างจึงแปลว่าผ่านทั้งหมด */
const onlyErrors = <TValues>(errors: FieldErrors<TValues>) =>
  Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message),
  ) as FieldErrors<TValues>

const checkMethod = (method: string) => (method ? undefined : "เลือกวิธีชำระเงิน")

export const isBelowDeposit = (
  amount: string,
  { depositShortfall }: Pick<ReceiptLimits, "depositShortfall">,
) => toSatang(amount) > ZERO && toSatang(amount) < toSatang(depositShortfall)

export const checkReceipt = (
  { method, amount, slip, reason }: ReceiptValues,
  limits: ReceiptLimits,
): FieldErrors<ReceiptValues> => {
  const isLess = isBelowDeposit(amount, limits)
  const lessError =
    isLess && !limits.canReceiveLess
      ? `ต่ำกว่ามัดจำขั้นต่ำ ${formatBaht(limits.depositShortfall)} ต้องให้ผู้จัดการบันทึก`
      : undefined

  return onlyErrors<ReceiptValues>({
    method: checkMethod(method),
    amount: checkAmount(amount, limits.receivable) ?? lessError,
    slip: method === "TRANSFER" && !slip ? "แนบสลิปโอนเงิน" : undefined,
    reason: isLess && limits.canReceiveLess ? checkReason(reason) : undefined,
  })
}

/** ใช้กับค่าที่ผ่าน `checkReceipt` แล้วเท่านั้น */
export const toReceiptBody = (
  { method, amount, slip, reason }: ReceiptValues,
  limits: ReceiptLimits,
): PaymentType.ReceiptBody => {
  const fields = { amount: amount.trim(), ...(isBelowDeposit(amount, limits) && { reason }) }
  return method === "TRANSFER"
    ? { method, ...fields, slipPath: slip?.path ?? "" }
    : { method: "CASH", ...fields }
}

export const suggestReceiptAmount = ({
  receivable,
  depositShortfall,
}: Pick<ReceiptLimits, "receivable" | "depositShortfall">) =>
  toSatang(depositShortfall) > ZERO ? depositShortfall : receivable

export const checkRefund = (
  { method, amount, reason }: RefundValues,
  netReceived: string,
): FieldErrors<RefundValues> =>
  onlyErrors<RefundValues>({
    method: checkMethod(method),
    amount: checkAmount(amount, netReceived),
    reason: checkReason(reason),
  })

export const suggestRefundAmount = ({
  amountToReturn,
}: Pick<PaymentType.OrderMoney, "amountToReturn">) =>
  toSatang(amountToReturn) > ZERO ? amountToReturn : ""

/** เทียบยอดที่ได้รับจริงกับที่บันทึกไว้และยอดค้าง ยอดที่ยังกรอกไม่เสร็จไม่ต้องเตือน */
export const compareWithSlip = (
  amount: string,
  { recorded, outstanding }: { recorded: string; outstanding: string },
) => {
  if (!isMoney(amount)) return { isDifferent: false, excess: null }
  const excess = toSatang(amount) - toSatang(outstanding)
  return {
    isDifferent: toSatang(amount) !== toSatang(recorded),
    excess: excess > ZERO ? satangToText(excess) : null,
  }
}
