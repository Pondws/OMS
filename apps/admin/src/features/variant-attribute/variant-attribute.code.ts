// ต้องตรงกับ variant-attribute.schema.ts ของ API
export const MAX_ATTRIBUTE_CODE = 20
export const MAX_OPTION_CODE = 10

export const ATTRIBUTE_CODE = new RegExp(`^[A-Z0-9_]{1,${MAX_ATTRIBUTE_CODE}}$`, "i")
export const OPTION_CODE = new RegExp(`^[A-Z0-9]{1,${MAX_OPTION_CODE}}$`, "i")

/**
 * ล็อกเฉพาะเมื่อช่องมีรหัสเดิมอยู่ ข้อมูลที่โหลดใหม่เบื้องหลังอาจบอกว่ามีสินค้าใช้แล้วหลังแก้รหัสไป
 * ถ้าล็อกตอนนั้นจะพิมพ์รหัสเดิมกลับไม่ได้
 */
export const getCodeLock = (
  saved: { code: string | null; inUse: boolean } | undefined,
  // useWatch คืน undefined ชั่วขณะเมื่อโหลดข้อมูลใหม่แล้วแถวลดลง
  value = "",
) => {
  if (!saved?.inUse || !saved.code) return undefined
  const readOnly = value.trim().toUpperCase() === saved.code
  return {
    readOnly,
    reason: readOnly ? "มีสินค้าใช้อยู่ เปลี่ยนรหัสไม่ได้" : `มีสินค้าใช้อยู่ ต้องใช้รหัสเดิม ${saved.code}`,
  }
}

// ชื่อที่มีตัวอื่นปน เช่น "2 ปอนด์" หรือ "1.5 LB" คืนค่าว่าง เพราะตัดทิ้งแล้วความหมายเปลี่ยน
export const suggestAttributeCode = (name: string) =>
  /^[A-Z0-9 _-]+$/i.test(name)
    ? name
        .trim()
        .replace(/[ _-]+/g, "_")
        .slice(0, MAX_ATTRIBUTE_CODE)
        .replace(/^_|_$/g, "")
        .toUpperCase()
    : ""

export const suggestOptionCode = (name: string) =>
  /^[A-Z0-9 _-]+$/i.test(name)
    ? name.replace(/[ _-]/g, "").slice(0, MAX_OPTION_CODE).toUpperCase()
    : ""
