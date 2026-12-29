import { z } from "zod"

const listItem = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  coverUrl: z.string().nullable(),
  category: z.object({ id: z.string(), name: z.string() }),
  /** รวม SKU ที่ปิดขาย ไม่รวมที่ลบแล้ว */
  skuCount: z.number(),
  /** ราคาและสต็อกนับเฉพาะ SKU ที่เปิดขาย ถ้าไม่มีเลยนับทุก SKU และราคาเป็น null เมื่อไม่มี SKU */
  minPrice: z.string().nullable(),
  maxPrice: z.string().nullable(),
  totalStock: z.number(),
  updatedAt: z.iso.datetime(),
})

export const productResponse = {
  list: z.object({
    data: z.array(listItem),
    meta: z.object({ total: z.number(), totalPages: z.number() }),
  }),
}

export type ListItemResponse = z.infer<typeof listItem>
