import type { SortParams } from "@/lib/list-sort"
import { Status } from "@/types/status-type"

import type { PRODUCT_SORTS } from "./product.const"
import type { ListItemResponse, ProductDetailResponse } from "./product.response"

export interface ImageInput {
  path: string
  alt: string | null
  sortOrder: number
}

export namespace ProductType {
  export type ListItem = ListItemResponse

  export interface ListParams extends SortParams<(typeof PRODUCT_SORTS)[number]> {
    page?: number
    limit?: number
    search?: string
    categoryId?: string
    status?: string
  }

  export type ProductDetail = ProductDetailResponse

  export interface ProductForm {
    name: string
    slug: string
    skuPrefix: string | null
    description: string | null
    status: Status
    /** ส่งเฉพาะตอนแก้ไข เป็นค่าที่ได้ตอนโหลด */
    updatedAt?: string
    categoryId: string
    tagIds: string[]
    attributes: {
      attributeId: string
      showImage: boolean
      optionIds: string[]
    }[]
    skus: {
      sku: string
      price: string
      compareAtPrice: string | null
      /** ส่งเฉพาะ SKU ใหม่ สต็อกของ SKU เดิมแก้ที่หน้าสต็อก */
      initialStock?: number
      weightGrams: number | null
      status: Status
      optionIds: string[]
    }[]
    images: ImageInput[]
    imageGroups: { optionIds: string[]; images: ImageInput[] }[]
  }
}
