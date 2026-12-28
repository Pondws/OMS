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

/** กลุ่มรูป = ทุกชุดค่าของตัวเลือกที่ติ๊ก "ใช้รูปตามตัวเลือกนี้" กลุ่มที่มีอยู่แล้วใช้รูปเดิมต่อ */
export function buildImageGroups(
  attributes: ProductAttribute[],
  current: ImageGroup[],
): ImageGroup[] {
  const imageAttributes = attributes.filter((o) => o.showImage && o.selectedOptionIds.length > 0)
  if (imageAttributes.length === 0) return []

  return cartesian(imageAttributes).map((optionIds) => {
    const existing = current.find((g) => sameIds(g.optionIds, optionIds))
    return existing ?? { optionIds, images: [] }
  })
}

/**
 * สร้าง SKU ทุกชุดจากค่าที่เลือก
 * - ชุดค่าตรงกับแถวเดิมพอดี → ใช้แถวเดิม
 * - เพิ่มหรือเอาตัวเลือกออก → คัดลอกราคาและการตั้งค่าจากแถวเดิมที่เกี่ยวข้อง
 */
export function buildSkus(attributes: ProductAttribute[], current: SkuRow[]): SkuRow[] {
  const active = attributes.filter((o) => o.selectedOptionIds.length > 0)

  const combos = active.reduce<{ id: string; name: string }[][]>(
    (acc, o) => {
      const values = o.options.filter((v) => o.selectedOptionIds.includes(v.id))
      return acc.flatMap((combo) => values.map((v) => [...combo, v]))
    },
    [[]],
  )

  // เรียง id ก่อนต่อกัน เพื่อให้สลับลำดับตัวเลือกแล้วยังจับคู่ SKU เดิมได้
  const toKey = (ids: string[]) => [...ids].sort().join("|")
  const byKey = new Map(current.map((s) => [toKey(s.optionIds), s]))
  const claimed = new Set<SkuRow>() // SKU เดิมที่ถูกส่งต่อ id ไปแล้ว

  const exact = combos.map((combo) => {
    const found = byKey.get(toKey(combo.map((v) => v.id)))
    if (found) claimed.add(found)
    return found
  })

  return combos.map((combo, i) => {
    const optionIds = combo.map((v) => v.id)
    if (exact[i]) return { ...exact[i], optionIds }

    const base: SkuRow = {
      optionIds,
      sku: combo
        .map((v) => v.name)
        .join("-")
        .replace(/\s+/g, "-")
        .toUpperCase()
        .slice(0, 64),
      price: "",
      compareAtPrice: "",
      stock: 0,
      weightGrams: null,
      status: "ACTIVE",
    }

    // SKU เดิมที่เกี่ยวข้อง: ชุดใหม่ครอบชุดเดิม (เพิ่มตัวเลือก) หรือชุดเดิมครอบชุดใหม่ (ลบตัวเลือก)
    const isRelated = (s: SkuRow) =>
      s.optionIds.every((id) => optionIds.includes(id)) ||
      optionIds.every((id) => s.optionIds.includes(id))
    const related = current.find((s) => isRelated(s) && !claimed.has(s)) ?? current.find(isRelated)
    if (!related) return base

    const template = {
      price: related.price,
      compareAtPrice: related.compareAtPrice,
      weightGrams: related.weightGrams,
      status: related.status,
    }

    // SKU เดิมถูกส่งต่อไปแล้ว: คัดลอกแค่ราคาและการตั้งค่า
    if (claimed.has(related)) return { ...base, ...template }

    // ส่งต่อ id และสต็อกให้ชุดแรกที่เกี่ยวข้อง
    claimed.add(related)
    return { ...base, ...template, ...(related.id && { id: related.id }), stock: related.stock }
  })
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
        options: s.data?.options ?? [],
        selectedOptionIds: [],
        showImage: false,
      },
  )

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
) =>
  attributes.map((o, i) =>
    i === index ? { ...o, selectedOptionIds: selectAll ? o.options.map((x) => x.id) : [] } : o,
  )

export const toggleShowImage = (attributes: ProductAttribute[], index: number) =>
  attributes.map((o, i) => (i === index ? { ...o, showImage: !o.showImage } : o))
