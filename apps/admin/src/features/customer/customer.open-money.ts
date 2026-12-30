import { isAxiosError } from "axios"

import { formatBaht } from "@/lib/format-money"
import { isConflictError } from "@/lib/handle-error"

import { customerResponse } from "./customer.response"
import type { CustomerType } from "./customer.types"

/** รายการล่าสุดที่ API แนบมาเมื่อลบไม่ได้ เพราะมีเงินค้างที่ยังไม่ได้แสดงให้เห็น */
export const getOpenMoneyFromError = (error: unknown) =>
  isAxiosError(error) && isConflictError(error)
    ? customerResponse.openMoney.safeParse(error.response?.data).data?.data
    : undefined

export const describeOpenMoney = (
  order: Pick<CustomerType.OpenMoneyOrder, "outstanding" | "amountToReturn" | "pendingAmount">,
) =>
  [
    ["ค้างชำระ", order.outstanding],
    ["ต้องคืน", order.amountToReturn],
    ["มีสลิปรอตรวจ", order.pendingAmount],
  ]
    .filter(([, amount]) => Number(amount) > 0)
    .map(([label, amount]) => `${label} ${formatBaht(amount)}`)
