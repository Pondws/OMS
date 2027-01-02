import { formatBaht } from "@/lib/format-money"

import type { ProductSetType } from "./product-set.types"

const MAX_BLOCKED_ITEMS = 3

const REASON_TEXT: Record<ProductSetType.Blocker["options"][number]["reason"], string> = {
  INACTIVE: "ปิดขาย",
  DELETED: "ลบแล้ว",
}

export const getItemName = ({
  productName,
  variantLabel,
}: Pick<ProductSetType.Option, "productName" | "variantLabel">) =>
  [productName, variantLabel].filter(Boolean).join(" · ")

export const hasChoice = ({ groups }: Pick<ProductSetType.ProductSet, "groups">) =>
  groups.some(({ options }) => options.length > 1)

export const getContents = ({ groups }: Pick<ProductSetType.ProductSet, "groups">) =>
  groups.map(({ id, name, pickCount, options }) => {
    const isChoice = options.length > 1
    return {
      id,
      isChoice,
      text: isChoice
        ? `${name} เลือก ${pickCount.toLocaleString()} ชิ้นจาก ${options.length.toLocaleString()} แบบ`
        : `${getItemName(options[0])} ${pickCount.toLocaleString()} ชิ้น`,
    }
  })

/** เทียบกับซื้อแยกในแบบที่ประหยัดน้อยที่สุด */
export const getSaving = (minSaving: string | null, isChoosable: boolean) => {
  if (minSaving === null) return null
  const amount = formatBaht(minSaving.replace("-", ""))
  const some = isChoosable ? "บางแบบ" : ""
  if (minSaving.startsWith("-")) {
    const text = isChoosable ? `บางแบบแพงกว่าซื้อแยก สูงสุด ${amount}` : `แพงกว่าซื้อแยก ${amount}`
    return { text, isWarning: true }
  }
  if (Number(minSaving) === 0) return { text: `${some}ราคาเท่ากับซื้อแยก`, isWarning: false }
  return {
    text: isChoosable ? `ประหยัดอย่างน้อย ${amount}` : `ประหยัด ${amount}`,
    isWarning: false,
  }
}

/** เหตุผลที่เซ็ตขายไม่ได้ กลุ่มละบรรทัด */
export const getBlockerTexts = (blockers: ProductSetType.Blocker[]) =>
  blockers.map(({ groupName, options }) => {
    const items = options
      .slice(0, MAX_BLOCKED_ITEMS)
      .map((option) => `${getItemName(option)} (${REASON_TEXT[option.reason]})`)
      .join(", ")
    const rest = options.length - MAX_BLOCKED_ITEMS
    const more = rest > 0 ? ` และอีก ${rest.toLocaleString()} รายการ` : ""
    return groupName ? `${groupName} เลือกไม่ครบ: ${items}${more}` : items
  })
