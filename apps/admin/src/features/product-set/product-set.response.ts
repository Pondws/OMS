import { z } from "zod"

const status = z.enum(["ACTIVE", "INACTIVE"])
const unavailableReason = z.enum(["INACTIVE", "DELETED"])

const option = z.object({
  skuId: z.string(),
  sku: z.string(),
  productName: z.string(),
  variantLabel: z.string().nullable(),
  coverUrl: z.string().nullable(),
  /** ราคาขายแยกชิ้น */
  price: z.string(),
  stock: z.number(),
  /** จำนวนในออเดอร์ที่ยังไม่ได้ตัดสต็อก */
  reserved: z.number(),
  extraPrice: z.string(),
  defaultQuantity: z.number(),
  /** null = เลือกได้ */
  unavailableReason: unavailableReason.nullable(),
})

const productSet = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  image: z.object({ path: z.string(), url: z.string() }).nullable(),
  price: z.string(),
  status,
  createdAt: z.iso.datetime(),
  /** ส่งกลับไปตอนบันทึก เพื่อตรวจว่ามีคนแก้ไปก่อนหรือไม่ */
  updatedAt: z.iso.datetime(),
  groups: z.array(
    z.object({
      id: z.string(),
      name: z.string().nullable(),
      pickCount: z.number(),
      /** null = เลือกแบบเดิมซ้ำได้ไม่จำกัด */
      maxPerOption: z.number().nullable(),
      options: z.array(option),
    }),
  ),
  /** ติดลบ = มีแบบที่แพงกว่าซื้อแยก null = ตัวที่ยังไม่ลบไม่พอให้เลือกครบ */
  minSaving: z.string().nullable(),
  maxPrice: z.string().nullable(),
  isSellable: z.boolean(),
  /** กลุ่มที่เลือกไม่ครบ พร้อมของที่ปิดขายหรือลบแล้ว */
  blockers: z.array(
    z.object({
      groupId: z.string(),
      groupName: z.string().nullable(),
      options: z.array(
        z.object({
          skuId: z.string(),
          productName: z.string(),
          variantLabel: z.string().nullable(),
          reason: unavailableReason,
        }),
      ),
    }),
  ),
  available: z.number(),
})

export const productSetResponse = {
  list: z.object({
    data: z.array(productSet),
    meta: z.object({ total: z.number(), totalPages: z.number() }),
  }),
  detail: z.object({ data: productSet }),
}

export type ProductSetResponse = z.infer<typeof productSet>
