import type { SortParams } from "@/lib/list-sort"
import type { PaginationType } from "@/types/pagination-type"
import { Status } from "@/types/status-type"

import type { VARIANT_ATTRIBUTE_SORTS } from "./variant-attribute.const"
import type {
  DisplayTypeResponse,
  ListItemResponse,
  OptionResponse,
  VariantAttributeDetailResponse,
  VariantAttributeResponse,
} from "./variant-attribute.response"

export namespace VariantAttributeType {
  export type ListParams = PaginationType & SortParams<(typeof VARIANT_ATTRIBUTE_SORTS)[number]>
  /** รูปแบบการแสดงในหน้าร้าน */
  export type DisplayType = DisplayTypeResponse

  /** ค่าของตัวเลือก เช่น แดง, M (ที่ API ส่งกลับมา) */
  export type Option = OptionResponse

  export type VariantAttribute = VariantAttributeResponse

  export type VariantAttributeDetail = VariantAttributeDetailResponse

  /** รายการไม่มี `options` มีแค่จำนวน */
  export type ListItem = ListItemResponse

  export interface OptionForm {
    /** ไม่ส่ง = สร้างตัวเลือกใหม่ */
    id?: string
    name: string
    code: string
    /** ส่ง null เมื่อ type = "TEXT" */
    colorHex: string | null
  }

  export interface VariantAttributeForm {
    name: string
    code: string
    status: Status
    type: DisplayType
    options: OptionForm[]
    /** ส่งเฉพาะตอนแก้ไข เป็นค่าที่ได้ตอนโหลด */
    updatedAt?: string
  }
}
