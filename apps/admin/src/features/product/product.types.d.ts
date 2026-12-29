import { VariantAttributeType } from "@/features/variant-attribute"
import { Status } from "@/types/status-type"

import type { ListItemResponse } from "./product.response"

export interface Image {
  id: string
  path: string
  url: string
  alt: string | null
  sortOrder: number
}

export interface ImageInput {
  path: string
  alt: string | null
  sortOrder: number
}

export namespace ProductType {
  export type ListItem = ListItemResponse

  export interface ListParams {
    page?: number
    limit?: number
    search?: string
    categoryId?: string
    status?: string
  }

  export interface ProductDetail {
    id: string
    name: string
    slug: string
    description: string | null
    status: Status
    category: { id: string; name: string }
    tags: { id: string; name: string }[]
    // TODO: ตอนทำ get by id ต้องให้ backend ส่งรูปแบบนี้ (ตอนนี้ backend ยังส่ง ProductAttribute ดิบ)
    attributes: {
      attributeId: string
      name: string
      type: VariantAttributeType.DisplayType
      showImage: boolean
      values: { id: string; name: string; colorHex: string | null; sortOrder: number }[]
    }[]
    skus: {
      id: string
      sku: string
      price: string
      compareAtPrice: string | null
      stock: number
      weightGrams: number | null
      status: Status
      optionIds: string[]
    }[]
    images: Image[]
    imageGroups: { id: string; optionIds: string[]; images: Image[] }[]
  }

  export interface ProductForm {
    name: string
    slug: string
    description: string | null
    status: Status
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
      initialStock: number
      weightGrams: number | null
      status: Status
      optionIds: string[]
    }[]
    images: ImageInput[]
    imageGroups: { optionIds: string[]; images: ImageInput[] }[]
  }
}
