// ต้องตรงกับ product-tag.schema.ts ของ API
export const TAG_COLORS = [
  { value: "#F9DDE4", label: "ชมพู" },
  { value: "#FBEFC2", label: "เหลือง" },
  { value: "#FBE0CF", label: "พีช" },
  { value: "#DDEDD5", label: "เซจ" },
  { value: "#DCE7F5", label: "ฟ้า" },
  { value: "#E7DFF3", label: "ม่วง" },
  { value: "#D5EEE7", label: "มินต์" },
  { value: "#ECEBE7", label: "เทา" },
] as const

export type TagColor = (typeof TAG_COLORS)[number]["value"]

export const TAG_COLOR_VALUES = TAG_COLORS.map((color) => color.value)

export const DEFAULT_TAG_COLOR: TagColor = "#ECEBE7"
