// ต้องตรงกับ variant-attribute.schema.ts ของ API
const MAX_ATTRIBUTE_CODE = 20
const MAX_OPTION_CODE = 10

export const ATTRIBUTE_CODE = new RegExp(`^[A-Z0-9_]{1,${MAX_ATTRIBUTE_CODE}}$`, "i")
export const OPTION_CODE = new RegExp(`^[A-Z0-9]{1,${MAX_OPTION_CODE}}$`, "i")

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
  /^[A-Z0-9 ]+$/i.test(name) ? name.replaceAll(" ", "").slice(0, MAX_OPTION_CODE).toUpperCase() : ""
