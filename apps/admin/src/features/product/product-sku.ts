import { MAX_SKU_LENGTH } from "./product.const"
import type { ImageGroup, ProductAttribute, SkuRow, VariantAttributeOption } from "./product.schema"

/** ชุดค่าสองชุดเหมือนกันไหม โดยไม่สนลำดับ */
export const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))

/** ทุกชุดของค่าที่เลือก เรียงตามลำดับใน options */
const cartesian = (attributes: ProductAttribute[]) =>
  attributes.reduce<string[][]>(
    (acc, o) => {
      const ids = o.options.filter((v) => o.selectedOptionIds.includes(v.id)).map((v) => v.id)
      return acc.flatMap((combo) => ids.map((id) => [...combo, id]))
    },
    [[]],
  )

/**
 * กลุ่มรูป = ทุกชุดค่าของตัวเลือกที่ติ๊ก "ใช้รูปตามตัวเลือกนี้" กลุ่มที่มีอยู่แล้วใช้รูปเดิมต่อ
 * @param saved กลุ่มที่โหลดมา ใช้คืนรูปเมื่อเอาตัวเลือกออกแล้วติ๊กกลับ
 */
export function buildImageGroups(
  attributes: ProductAttribute[],
  current: ImageGroup[],
  saved: ImageGroup[] = [],
): ImageGroup[] {
  const imageAttributes = attributes.filter((o) => o.showImage && o.selectedOptionIds.length > 0)
  if (imageAttributes.length === 0) return []

  return cartesian(imageAttributes).map((optionIds) => {
    const isSame = (g: ImageGroup) => sameIds(g.optionIds, optionIds)
    const existing = current.find(isSame) ?? saved.find(isSame)
    return existing ?? { optionIds, images: [] }
  })
}

/** @param taken รหัสตัวพิมพ์ใหญ่ที่ใช้ไม่ได้ */
const suggestCode = (names: string[], taken: Set<string>) => {
  const base = names.join("-").replace(/\s+/g, "-").toUpperCase().slice(0, MAX_SKU_LENGTH)
  let code = base
  for (let n = 2; taken.has(code); n++) {
    const suffix = `-${n}`
    code = base.slice(0, MAX_SKU_LENGTH - suffix.length) + suffix
  }
  return code
}

/**
 * สร้าง SKU ทุกชุดจากค่าที่เลือก
 * - ชุดค่าตรงกับแถวในฟอร์มหรือแถวที่โหลดมา → ใช้แถวนั้น
 * - ชุดใหม่ → คัดลอกแค่ราคาและการตั้งค่าจากแถวที่เกี่ยวข้อง
 *   เพราะตัวเลือกของ SKU ที่มีประวัติสต็อกแล้วต้องไม่เปลี่ยนความหมาย
 * @param saved SKU ที่โหลดมา รหัสของแถวเหล่านี้ให้แถวใหม่ใช้ไม่ได้แม้จะถูกเอาออก
 */
export function buildSkus(
  attributes: ProductAttribute[],
  current: SkuRow[],
  saved: SkuRow[] = [],
): SkuRow[] {
  const active = attributes.filter((o) => o.selectedOptionIds.length > 0)
  const nameOf = new Map(active.flatMap((o) => o.options.map((v) => [v.id, v.name] as const)))
  const taken = new Set(saved.map((s) => s.sku.toUpperCase()))

  // เรียง id ก่อนต่อกัน เพื่อให้สลับลำดับตัวเลือกแล้วยังจับคู่ SKU เดิมได้
  const toKey = (ids: string[]) => [...ids].sort().join("|")
  const byKey = new Map([...saved, ...current].map((s) => [toKey(s.optionIds), s]))

  return cartesian(active).map((optionIds) => {
    const existing = byKey.get(toKey(optionIds))
    if (existing) return { ...existing, optionIds }

    // ชุดใหม่ครอบชุดเดิม (เพิ่มคุณลักษณะ) หรือชุดเดิมครอบชุดใหม่ (เอาคุณลักษณะออก)
    const related = current.find(
      (s) =>
        s.optionIds.every((id) => optionIds.includes(id)) ||
        optionIds.every((id) => s.optionIds.includes(id)),
    )

    return {
      optionIds,
      sku: suggestCode(
        optionIds.map((id) => nameOf.get(id) ?? ""),
        taken,
      ),
      price: related?.price ?? "",
      compareAtPrice: related?.compareAtPrice ?? "",
      stock: 0,
      weightGrams: related?.weightGrams ?? null,
      status: related?.status ?? "ACTIVE",
    }
  })
}

/** SKU ที่โหลดมาแต่ไม่อยู่ในฟอร์มแล้ว จะถูกลบเมื่อบันทึก */
export const getRemovedSkus = (saved: SkuRow[], current: SkuRow[]) => {
  const kept = new Set(current.map((s) => s.id))
  return saved.filter((s) => !kept.has(s.id))
}

export const removeSkusTitle = (skus: Pick<SkuRow, "stock">[]) => {
  const stock = skus.reduce((sum, s) => sum + s.stock, 0)
  const left = stock > 0 ? `มีสต็อกเหลือรวม ${stock.toLocaleString()} ชิ้น` : "ไม่มีสต็อกเหลือ"
  return `ลบ SKU ${skus.length.toLocaleString()} รายการ ${left}`
}

type SelectedAttribute = {
  value: string
  label: string
  data?: Pick<VariantAttributeOption, "options">
}

/** ตัวเลือกที่มีอยู่แล้วใช้ข้อมูลเดิม ค่าที่เลือกและ showImage จึงไม่หาย */
export const mergeAttributes = (
  selected: SelectedAttribute[],
  current: ProductAttribute[],
): ProductAttribute[] =>
  selected.map(
    (s) =>
      current.find((o) => o.attributeId === s.value) ?? {
        attributeId: s.value,
        name: s.label,
        status: "ACTIVE",
        options: s.data?.options ?? [],
        selectedOptionIds: [],
        showImage: false,
      },
  )

/** คุณลักษณะที่ปิดใช้งานแล้ว ใช้ตัวเลือกเดิมของสินค้าต่อได้ แต่เพิ่มตัวเลือกไม่ได้ */
export const canSelectOption = (
  attribute: ProductAttribute,
  optionId: string,
  savedOptionIds: Set<string>,
) => attribute.status === "ACTIVE" || savedOptionIds.has(optionId)

export const toggleOption = (attributes: ProductAttribute[], index: number, optionId: string) =>
  attributes.map((o, i) => {
    if (i !== index) return o
    const on = o.selectedOptionIds.includes(optionId)
    return {
      ...o,
      // กรองจาก options เพื่อให้ลำดับตรงกับ sortOrder เสมอ
      selectedOptionIds: o.options
        .filter((x) => (x.id === optionId ? !on : o.selectedOptionIds.includes(x.id)))
        .map((x) => x.id),
    }
  })

export const toggleAllOptions = (
  attributes: ProductAttribute[],
  index: number,
  selectAll: boolean,
  canSelect: (attribute: ProductAttribute, optionId: string) => boolean = () => true,
) =>
  attributes.map((o, i) => {
    if (i !== index) return o
    const ids = o.options.map((x) => x.id).filter((id) => canSelect(o, id))
    return { ...o, selectedOptionIds: selectAll ? ids : [] }
  })

export const toggleShowImage = (attributes: ProductAttribute[], index: number) =>
  attributes.map((o, i) => (i === index ? { ...o, showImage: !o.showImage } : o))
