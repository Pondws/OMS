import { Status } from "@/types/status-type"

export namespace VariantAttributeType {
  /** รูปแบบการแสดงในหน้าร้าน */
  export type DisplayType = "TEXT" | "CIRCLE"

  /** ค่าของตัวเลือก เช่น แดง, M (ที่ API ส่งกลับมา) */
  export interface Option {
    id: string
    name: string
    /** มีค่าเมื่อ type = "CIRCLE" */
    colorHex: string | null
    sortOrder: number
  }

  export interface VariantAttribute {
    id: string
    name: string
    type: DisplayType
    status: Status
    options: Option[]
    createdAt: string
    updatedAt: string
  }

  /** รายตัวบอกด้วยว่าตัวเลือกไหนลบไม่ได้ */
  export interface VariantAttributeDetail extends Omit<VariantAttribute, "options"> {
    options: (Option & {
      /** มี SKU หรือกลุ่มรูปใช้อยู่ รวมสินค้าที่ลบแล้ว */
      inUse: boolean
    })[]
  }

  /** รายการไม่มี `options` มีแค่จำนวน */
  export interface ListItem extends Omit<VariantAttribute, "options"> {
    optionCount: number
    /** ไม่นับสินค้าที่ถูกลบ */
    productCount: number
  }

  export interface OptionForm {
    /** ไม่ส่ง = สร้างตัวเลือกใหม่ */
    id?: string
    name: string
    /** ส่ง null เมื่อ type = "TEXT" */
    colorHex: string | null
  }

  export interface VariantAttributeForm {
    name: string
    status: Status
    type: DisplayType
    options: OptionForm[]
    /** ส่งเฉพาะตอนแก้ไข เป็นค่าที่ได้ตอนโหลด */
    updatedAt?: string
  }
}
