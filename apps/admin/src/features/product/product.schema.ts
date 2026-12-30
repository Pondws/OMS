import { z } from "zod"

import { Helper } from "@/lib/helper-function"
import { slugSchema } from "@/lib/slug"
import { multilineTextSchema, requiredTextSchema } from "@/lib/text-schema"

import {
  MAX_ATTRIBUTES,
  MAX_IMAGES,
  MAX_SELECTED_OPTIONS,
  MAX_SKU_LENGTH,
  MAX_SKU_PREFIX_LENGTH,
  MAX_SKUS,
  MAX_TAGS,
} from "./product.const"

// ต้องตรงกับ product.schema.ts ของ API
export const PRODUCT_LENGTH = { name: 200, description: 5000 }
export const MAX_START_STOCK = 1_000_000
export const MAX_WEIGHT_GRAMS = 50_000

const moneySchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, "รูปแบบราคาไม่ถูกต้อง")
  .refine((v) => Number(v) > 0, "ราคาต้องมากกว่า 0")

const SKU_PREFIX_MESSAGE = `ใช้ได้เฉพาะ A–Z 0–9 และ - คั่นกลาง ไม่เกิน ${MAX_SKU_PREFIX_LENGTH} ตัว`
// ตรวจก่อนแปลงเป็นตัวพิมพ์ใหญ่ ไม่งั้น "ß" จะกลายเป็น "SS" แล้วผ่าน
const skuPrefixSchema = z
  .string()
  .trim()
  .max(MAX_SKU_PREFIX_LENGTH, SKU_PREFIX_MESSAGE)
  .regex(/^([A-Z0-9]+(-[A-Z0-9]+)*)?$/i, SKU_PREFIX_MESSAGE)
  .toUpperCase()

const optionSchema = z.object({ label: z.string(), value: z.string() })

const variantOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** ตัวเลือกที่สร้างก่อนมีรหัสเป็น null */
  code: z.string().nullable(),
  colorHex: z.string().nullable(),
})

const productAttributeSchema = z
  .object({
    attributeId: z.string(),
    name: z.string(),
    status: z.enum(["ACTIVE", "INACTIVE"]),
    options: z.array(variantOptionSchema),
    selectedOptionIds: z
      .array(z.string())
      .min(1, "เลือกอย่างน้อย 1 ค่า")
      .max(MAX_SELECTED_OPTIONS, `เลือกได้ไม่เกิน ${MAX_SELECTED_OPTIONS} ค่า`),
    showImage: z.boolean(),
  })
  .superRefine((o, ctx) => {
    const available = new Set(o.options.map((v) => v.id))
    if (o.selectedOptionIds.some((id) => !available.has(id))) {
      ctx.addIssue({
        code: "custom",
        path: ["selectedOptionIds"],
        message: `มีค่าที่ไม่ใช่ของ ${o.name}`,
      })
    }
    if (new Set(o.selectedOptionIds).size !== o.selectedOptionIds.length) {
      ctx.addIssue({ code: "custom", path: ["selectedOptionIds"], message: "เลือกค่าซ้ำ" })
    }
  })

export const imageSchema = z.object({
  path: z.string().min(1),
  url: z.string(),
  /** หน้าจอยังแก้ไม่ได้ เก็บไว้ส่งค่าเดิมกลับไป */
  alt: z.string().nullable().optional(),
})

export const imageGroupSchema = z.object({
  optionIds: z.array(z.string()),
  images: z.array(imageSchema).max(5, "อัปโหลดได้ไม่เกิน 5 รูป"),
})

const skuSchema = z
  .object({
    /** ไม่มี = SKU ที่ยังไม่ได้บันทึก */
    id: z.string().optional(),
    optionIds: z.array(z.string()),
    sku: requiredTextSchema("กรอกรหัส SKU").max(
      MAX_SKU_LENGTH,
      `รหัสยาวได้ไม่เกิน ${MAX_SKU_LENGTH} ตัวอักษร`,
    ),
    /** ผู้ใช้แก้รหัสของแถวใหม่เองแล้ว ไม่ส่งไป API */
    skuEdited: z.boolean(),
    price: moneySchema,
    compareAtPrice: z.union([z.literal(""), moneySchema]),
    stock: z.number({ error: "กรอกจำนวน" }).int().min(0, "ต้องไม่ติดลบ"),
    weightGrams: z
      .number()
      .int()
      .positive("ต้องมากกว่า 0")
      .max(MAX_WEIGHT_GRAMS, `ต้องไม่เกิน ${MAX_WEIGHT_GRAMS.toLocaleString()}`)
      .nullable(),
    status: z.enum(["ACTIVE", "INACTIVE"]),
  })
  .refine((s) => !s.compareAtPrice || Number(s.compareAtPrice) > Number(s.price), {
    path: ["compareAtPrice"],
    message: "ต้องมากกว่าราคาขาย",
  })
  // สต็อกของ SKU เดิมแก้ในฟอร์มนี้ไม่ได้และไม่ถูกส่งไป API ถ้าตรวจด้วยจะบันทึกไม่ได้โดยไม่มีทางแก้
  .refine((s) => !!s.id || s.stock <= MAX_START_STOCK, {
    path: ["stock"],
    message: `ต้องไม่เกิน ${MAX_START_STOCK.toLocaleString()}`,
  })

export const productSchema = z
  .object({
    name: requiredTextSchema("กรุณากรอกชื่อสินค้า").max(
      PRODUCT_LENGTH.name,
      `ชื่อยาวได้ไม่เกิน ${PRODUCT_LENGTH.name} ตัวอักษร`,
    ),
    slug: slugSchema,
    /** ผู้ใช้แก้ slug เองแล้ว ไม่ส่งไป API */
    slugEdited: z.boolean(),
    skuPrefix: skuPrefixSchema,
    /** มีเฉพาะตอนแก้ไข เป็นค่าที่ได้ตอนโหลด */
    updatedAt: z.string().optional(),
    description: multilineTextSchema().max(
      PRODUCT_LENGTH.description,
      `รายละเอียดยาวได้ไม่เกิน ${PRODUCT_LENGTH.description.toLocaleString()} ตัวอักษร`,
    ),
    status: z.enum(["ACTIVE", "INACTIVE"]),
    category: optionSchema.nullable().refine((c): boolean => c !== null, "กรุณาเลือกหมวดหมู่สินค้า"),
    tags: z.array(optionSchema).max(MAX_TAGS, `เลือกได้ไม่เกิน ${MAX_TAGS} แท็ก`),
    images: z
      .array(imageSchema)
      .min(1, "ต้องมีรูปอย่างน้อย 1 รูป")
      .max(MAX_IMAGES, `อัปโหลดได้ไม่เกิน ${MAX_IMAGES} รูป`),
    attributes: z
      .array(productAttributeSchema)
      .max(MAX_ATTRIBUTES, `เลือกได้ไม่เกิน ${MAX_ATTRIBUTES} ตัวเลือก`),
    imageGroups: z.array(imageGroupSchema),
    skus: z.array(skuSchema).min(1, "ต้องมีอย่างน้อย 1 SKU"),
  })
  .superRefine((v, ctx) => {
    if (Helper.findDuplicateIndexes(v.attributes.map((o) => o.attributeId)).length) {
      ctx.addIssue({ code: "custom", path: ["attributes"], message: "เลือกตัวเลือกซ้ำ" })
    }

    const count = v.attributes.reduce((n, o) => n * o.selectedOptionIds.length, 1)
    if (count > MAX_SKUS) {
      ctx.addIssue({
        code: "custom",
        path: ["attributes"],
        message: `ได้ ${count} SKU เกินกว่าที่รองรับ (${MAX_SKUS})`,
      })
    }

    // SKU ต้องมีค่าครบทุกตัวเลือก ตัวเลือกละ 1 ค่า จากค่าที่เลือกไว้
    const selected = v.attributes.map((o) => new Set(o.selectedOptionIds))
    v.skus.forEach((s, index) => {
      const valid =
        s.optionIds.length === v.attributes.length &&
        selected.every((ids) => s.optionIds.filter((id) => ids.has(id)).length === 1)
      if (!valid) {
        ctx.addIssue({
          code: "custom",
          path: ["skus", index, "optionIds"],
          message: "SKU ไม่ตรงกับตัวเลือกที่เลือก",
        })
      }
    })

    Helper.findDuplicateIndexes(v.skus.map((s) => [...s.optionIds].sort().join("|"))).forEach(
      (index) => {
        ctx.addIssue({
          code: "custom",
          path: ["skus", index, "optionIds"],
          message: "ตัวเลือกซ้ำกับ SKU อื่น",
        })
      },
    )

    Helper.findDuplicateIndexes(v.skus.map((s) => s.sku)).forEach((index) => {
      ctx.addIssue({ code: "custom", path: ["skus", index, "sku"], message: "รหัส SKU ซ้ำ" })
    })

    if (v.status === "ACTIVE" && !v.skus.some((s) => s.status === "ACTIVE")) {
      ctx.addIssue({
        code: "custom",
        path: ["status"],
        message: "สินค้าที่เปิดขายต้องมี SKU ที่เปิดขายอย่างน้อย 1 รายการ",
      })
    }
  })

export type ProductFormValues = z.infer<typeof productSchema>
export type ProductAttribute = ProductFormValues["attributes"][number]
export type ProductImage = z.infer<typeof imageSchema>
export type ImageGroup = z.infer<typeof imageGroupSchema>
export type SkuRow = ProductFormValues["skus"][number]

export type VariantAttributeOption = {
  id: string
  name: string
  options: ProductAttribute["options"]
}
