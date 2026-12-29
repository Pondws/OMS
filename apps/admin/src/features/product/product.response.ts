import { z } from "zod"

const status = z.enum(["ACTIVE", "INACTIVE"])

const listItem = z.object({
  id: z.string(),
  name: z.string(),
  status,
  coverUrl: z.string().nullable(),
  category: z.object({ id: z.string(), name: z.string() }),
  /** รวม SKU ที่ปิดขาย ไม่รวมที่ลบแล้ว */
  skuCount: z.number(),
  /** ราคาและสต็อกนับเฉพาะ SKU ที่เปิดขาย ถ้าไม่มีเลยนับทุก SKU และราคาเป็น null เมื่อไม่มี SKU */
  minPrice: z.string().nullable(),
  maxPrice: z.string().nullable(),
  totalStock: z.number(),
  /** สต็อกของทุก SKU รวมที่ปิดขาย */
  remainingStock: z.number(),
  updatedAt: z.iso.datetime(),
})

const image = z.object({
  id: z.string(),
  path: z.string(),
  url: z.string(),
  alt: z.string().nullable(),
  sortOrder: z.number(),
})

const detail = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  skuPrefix: z.string().nullable(),
  description: z.string().nullable(),
  status,
  /** ส่งกลับไปตอนบันทึก เพื่อตรวจว่ามีคนแก้ไปก่อนหรือไม่ */
  updatedAt: z.iso.datetime(),
  category: z.object({ id: z.string(), name: z.string() }),
  tags: z.array(z.object({ id: z.string(), name: z.string() })),
  attributes: z.array(
    z.object({
      attributeId: z.string(),
      name: z.string(),
      status,
      showImage: z.boolean(),
      /** ทุกตัวเลือกของคุณลักษณะ ตัวที่สินค้าใช้ดูจาก skus[].optionIds */
      options: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          code: z.string().nullable(),
          colorHex: z.string().nullable(),
        }),
      ),
    }),
  ),
  skus: z.array(
    z.object({
      id: z.string(),
      sku: z.string(),
      price: z.string(),
      compareAtPrice: z.string().nullable(),
      stock: z.number(),
      weightGrams: z.number().nullable(),
      status,
      optionIds: z.array(z.string()),
    }),
  ),
  images: z.array(image),
  /** มีเฉพาะกลุ่มที่มีรูป และไม่รับประกันลำดับ */
  imageGroups: z.array(
    z.object({ id: z.string(), optionIds: z.array(z.string()), images: z.array(image) }),
  ),
})

export const productResponse = {
  list: z.object({
    data: z.array(listItem),
    meta: z.object({ total: z.number(), totalPages: z.number() }),
  }),
  detail: z.object({ data: detail }),
}

export type ListItemResponse = z.infer<typeof listItem>
export type ProductDetailResponse = z.infer<typeof detail>
