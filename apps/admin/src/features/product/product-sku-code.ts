import type { UseFormReturn } from "react-hook-form"

import { MAX_SKU_LENGTH, MAX_SKU_PREFIX_LENGTH } from "./product.const"
import type { ProductAttribute, ProductFormValues, SkuRow } from "./product.schema"

/** ตัดแล้วต้องไม่ลงท้ายด้วย - ไม่งั้นต่อท้ายแล้วได้ -- */
const cut = (code: string, max: number) => code.slice(0, max).replace(/-+$/, "")

/** รหัสนำหน้าที่ใช้เสนอรหัสได้ แม้ผู้ใช้ยังพิมพ์ไม่จบ เช่น "ck-" ได้ "CK" */
export const toSkuPrefix = (value: string) =>
  cut(
    value
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-/, ""),
    MAX_SKU_PREFIX_LENGTH,
  )

const toCode = (parts: string[]) =>
  cut(parts.filter(Boolean).join("-").replace(/\s+/g, "-").toUpperCase(), MAX_SKU_LENGTH)

/** @param taken รหัสตัวพิมพ์ใหญ่ที่ใช้ไม่ได้ */
const toUnique = (base: string, taken: Set<string>) => {
  if (!base) return ""
  let code = base
  for (let n = 2; taken.has(code); n++) {
    const suffix = `-${n}`
    code = cut(base, MAX_SKU_LENGTH - suffix.length) + suffix
  }
  return code
}

const isFixed = (s: SkuRow) => !!s.id || s.skuEdited

/**
 * เสนอรหัสให้แถวใหม่ที่ผู้ใช้ยังไม่ได้แก้รหัสเอง แถวอื่นไม่เปลี่ยน
 * @param saved SKU ที่โหลดมา รหัสของแถวเหล่านี้ใช้ซ้ำไม่ได้แม้จะถูกเอาออก
 */
export function suggestSkuCodes(
  attributes: ProductAttribute[],
  skus: SkuRow[],
  saved: SkuRow[],
  prefix: string,
): SkuRow[] {
  const codeOf = new Map(
    attributes.flatMap((a) => a.options.map((o) => [o.id, o.code ?? o.name] as const)),
  )
  const taken = new Set([...saved, ...skus.filter(isFixed)].map((s) => s.sku.trim().toUpperCase()))
  const usablePrefix = toSkuPrefix(prefix)

  return skus.map((s) => {
    if (isFixed(s)) return s
    const parts = s.optionIds.map((id) => codeOf.get(id) ?? "")
    const sku = toUnique(toCode([usablePrefix, ...parts]), taken)
    taken.add(sku)
    return sku === s.sku ? s : { ...s, sku }
  })
}

/**
 * รหัส SKU ตามรหัสนำหน้าจนกว่าผู้ใช้จะแก้เอง ล้างช่องแล้วกลับมาตามใหม่
 * จดการแก้ไว้ใน skuEdited เพราะผู้ใช้อาจพิมพ์รหัสที่ตรงกับที่เสนอพอดี
 */
export const skuCodesFromPrefix = ({
  getValues,
  setValue,
}: Pick<UseFormReturn<ProductFormValues>, "getValues" | "setValue">) => ({
  onPrefixChange: (prefix: string, saved: SkuRow[], shouldValidate = false) => {
    const current = getValues("skus")
    const next = suggestSkuCodes(getValues("attributes"), current, saved, prefix)
    // setValue สร้างแถวในตารางใหม่ทั้งหมด จึงข้ามเมื่อไม่มีรหัสไหนเปลี่ยน
    if (next.every((s, i) => s === current[i])) return
    setValue("skus", next, { shouldDirty: true, shouldValidate })
  },

  onSkuChange: (index: number, sku: string) => {
    // SKU เดิมไม่ถูกเสนอรหัสใหม่อยู่แล้ว และถ้าจดไว้ ฟอร์มจะนับว่ามีการแก้แม้พิมพ์กลับเป็นค่าเดิม
    if (getValues(`skus.${index}.id`)) return
    setValue(`skus.${index}.skuEdited`, sku.trim() !== "")
  },
})
