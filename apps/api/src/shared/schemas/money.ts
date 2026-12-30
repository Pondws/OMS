import { z } from "zod"

/** มากสุดที่ Decimal(12,2) เก็บได้ */
export const MAX_AMOUNT = "9999999999.99"

/** จำนวนเงินรับเป็นข้อความ เพราะ number เก็บทศนิยมไม่แม่น */
export const moneySchema = z.string().regex(/^\d{1,10}(\.\d{1,2})?$/, "รูปแบบจำนวนเงินไม่ถูกต้อง")

export const positiveMoneySchema = moneySchema.regex(/[1-9]/, "จำนวนเงินต้องมากกว่า 0")
