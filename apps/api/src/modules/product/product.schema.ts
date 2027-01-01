import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"
import { slugSchema } from "../../shared/schemas/slug"
import { sortQuery } from "../../shared/schemas/sort-query"
import { multilineTextSchema, requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { MAX_STOCK_QUANTITY } from "../inventory/inventory.schema"
import { imagePathSchema } from "../upload-image/upload-image.schema"
import { productSort } from "./product.sort"

const statusSchema = z.enum(["ACTIVE", "INACTIVE"])
const moneySchema = z
  .string()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, "รูปแบบราคาไม่ถูกต้อง")
  .refine((v) => Number(v) > 0, "ราคาต้องมากกว่า 0")
const cmSchema = z.number().positive().max(99_999).nullable().optional()
// id ในฐานข้อมูลเป็นตัวพิมพ์เล็ก ต้องแปลงก่อนเทียบกับของที่สินค้าใช้อยู่
const idSchema = z.uuid().toLowerCase()
const MAX_IMAGES = 5

const SKU_PREFIX_MESSAGE = "รหัสนำหน้า SKU ใช้ได้เฉพาะ A–Z 0–9 และ - คั่นกลาง ไม่เกิน 20 ตัว"
// ตรวจก่อนแปลงเป็นตัวพิมพ์ใหญ่ ไม่งั้น "ß" จะกลายเป็น "SS" แล้วผ่าน
const skuPrefixSchema = z
  .string()
  .trim()
  .max(20, SKU_PREFIX_MESSAGE)
  .regex(/^([A-Z0-9]+(-[A-Z0-9]+)*)?$/i, SKU_PREFIX_MESSAGE)
  .toUpperCase()
  .transform((value) => value || null)

const imageSchema = z.strictObject({
  path: imagePathSchema("products"),
  alt: textSchema().max(200).nullable().optional(),
  sortOrder: z
    .number()
    .int()
    .min(0)
    .max(MAX_IMAGES - 1),
})

const imageList = (min: number) =>
  z
    .array(imageSchema)
    .min(min, "ต้องมีรูปอย่างน้อย 1 รูป")
    .max(MAX_IMAGES, `อัปโหลดได้ไม่เกิน ${MAX_IMAGES} รูป`)
    .refine((imgs) => new Set(imgs.map((i) => i.sortOrder)).size === imgs.length, "ลำดับรูปซ้ำกัน")

const attributeSchema = z
  .strictObject({
    attributeId: idSchema,
    showImage: z.boolean().default(false),
    optionIds: z.array(idSchema).min(1, "เลือกอย่างน้อย 1 ค่า").max(50),
  })
  .refine((o) => new Set(o.optionIds).size === o.optionIds.length, {
    path: ["optionIds"],
    message: "ค่าซ้ำกัน",
  })

const imageGroupSchema = z.strictObject({
  optionIds: z.array(idSchema).min(1).max(3),
  images: imageList(0),
})

const skuFields = z.strictObject({
  sku: requiredTextSchema("กรอกรหัส SKU").max(64),
  price: moneySchema,
  compareAtPrice: moneySchema.nullable().optional(),
  initialStock: z
    .number()
    .int()
    .min(0, "สต็อกต้องไม่ติดลบ")
    .max(MAX_STOCK_QUANTITY, "สต็อกต้องไม่เกิน 1,000,000"),
  status: statusSchema.default("ACTIVE"),
  weightGrams: z.number().int().positive().max(50_000).nullable().optional(),
  lengthCm: cmSchema,
  widthCm: cmSchema,
  heightCm: cmSchema,
  optionIds: z.array(idSchema).max(3).default([]),
})

const checkSku = (
  s: Pick<z.infer<typeof skuFields>, "price" | "compareAtPrice">,
  ctx: z.RefinementCtx,
) => {
  if (s.compareAtPrice && Number(s.compareAtPrice) <= Number(s.price)) {
    ctx.addIssue({
      code: "custom",
      path: ["compareAtPrice"],
      message: "ราคาก่อนลดต้องมากกว่าราคาขาย",
    })
  }
}

const skusSchema = <T extends z.ZodType>(sku: T) =>
  z.array(sku).min(1, "ต้องมีอย่างน้อย 1 SKU").max(200)

const productFields = z.strictObject({
  name: requiredTextSchema("กรุณากรอกชื่อสินค้า").max(200),
  slug: slugSchema,
  /** ตอนแก้ไข ไม่ส่งมาใช้ค่าเดิม ส่วน null หรือค่าว่างคือล้างค่า */
  skuPrefix: skuPrefixSchema.nullable().optional(),
  description: multilineTextSchema().max(5000).nullable().optional(),
  status: statusSchema.default("ACTIVE"),
  categoryId: z.uuid("เลือกหมวดหมู่").toLowerCase(),
  tagIds: z
    .array(idSchema)
    .max(50)
    .default([])
    .transform((ids) => [...new Set(ids)]),
  attributes: z.array(attributeSchema).max(3, "ตัวเลือกได้ไม่เกิน 3 ตัว").default([]),
  skus: skusSchema(skuFields.superRefine(checkSku)),
  images: imageList(1),
  imageGroups: z.array(imageGroupSchema).default([]),
})

type CheckedProduct = Pick<
  z.infer<typeof productFields>,
  "status" | "attributes" | "images" | "imageGroups"
> & { skus: Pick<z.infer<typeof skuFields>, "sku" | "status" | "optionIds">[] }

const checkProduct = (v: CheckedProduct, ctx: z.RefinementCtx) => {
  const issue = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: "custom", path, message })

  const attributeIds = v.attributes.map((o) => o.attributeId)
  if (new Set(attributeIds).size !== attributeIds.length)
    issue(["attributes"], "ใส่ตัวเลือกเดียวกันซ้ำไม่ได้")

  // ค่า → index ของตัวเลือกที่ค่านั้นอยู่ เช่น "ดำ" → 0 (สี), "M" → 1 (ไซส์)
  const attributeOf = new Map<string, number>()
  v.attributes.forEach((o, oi) =>
    o.optionIds.forEach((id) => {
      if (attributeOf.has(id)) issue(["attributes", oi, "optionIds"], "ค่าเดียวกันอยู่ในหลายตัวเลือก")
      attributeOf.set(id, oi)
    }),
  )

  if (v.attributes.length === 0 && v.skus.length !== 1) {
    issue(["skus"], "สินค้าที่ไม่มีตัวเลือกต้องมี SKU เดียว")
  }

  if (v.status === "ACTIVE" && !v.skus.some((s) => s.status === "ACTIVE")) {
    issue(["status"], "สินค้าที่เปิดขายต้องมี SKU ที่เปิดขายอย่างน้อย 1 รายการ")
  }

  const codes = new Set<string>()
  const combos = new Set<string>()
  v.skus.forEach((s, i) => {
    const code = s.sku.toUpperCase()
    if (codes.has(code)) issue(["skus", i, "sku"], "รหัส SKU ซ้ำ")
    codes.add(code)

    const owners = s.optionIds.map((id) => attributeOf.get(id))
    if (owners.some((o) => o === undefined)) {
      issue(["skus", i, "optionIds"], "มีค่าที่ไม่ได้เลือกไว้ในตัวเลือก")
    } else if (
      s.optionIds.length !== v.attributes.length ||
      new Set(owners).size !== v.attributes.length
    ) {
      issue(["skus", i, "optionIds"], "ต้องเลือกตัวเลือกละ 1 ค่า")
    }

    const combo = [...s.optionIds].sort().join("|")
    if (combos.has(combo)) issue(["skus", i, "optionIds"], "ชุดตัวเลือกซ้ำกับ SKU อื่น")
    combos.add(combo)
  })

  const imageAttributes = v.attributes.flatMap((o, i) => (o.showImage ? [i] : []))
  if (v.imageGroups.length > 0 && imageAttributes.length === 0) {
    issue(["imageGroups"], 'ต้องติ๊ก "ใช้รูปตามตัวเลือกนี้" อย่างน้อย 1 ตัวเลือก')
  }

  const groupCombos = new Set<string>()
  v.imageGroups.forEach((g, gi) => {
    const owners = g.optionIds.map((id) => attributeOf.get(id))
    const valid =
      g.optionIds.length === imageAttributes.length &&
      owners.every((o) => o !== undefined && v.attributes[o].showImage) &&
      new Set(owners).size === imageAttributes.length
    if (!valid) {
      issue(["imageGroups", gi, "optionIds"], "กลุ่มรูปต้องมีค่าจากตัวเลือกที่ใช้รูป ตัวเลือกละ 1 ค่า")
    }

    const combo = [...g.optionIds].sort().join("|")
    if (groupCombos.has(combo)) issue(["imageGroups", gi, "optionIds"], "กลุ่มรูปซ้ำกัน")
    groupCombos.add(combo)

    if (!v.skus.some((s) => g.optionIds.every((id) => s.optionIds.includes(id)))) {
      issue(["imageGroups", gi, "optionIds"], "ไม่มี SKU ของชุดตัวเลือกนี้")
    }
  })

  const paths = [...v.images, ...v.imageGroups.flatMap((g) => g.images)].map((i) => i.path)
  if (new Set(paths).size !== paths.length) issue(["images"], "ใช้รูปเดียวกันซ้ำ")
}

export const productBodySchema = productFields.superRefine(checkProduct)

export const updateProductBodySchema = productFields
  .extend({
    // สถานะไม่มีค่าเริ่มต้น ไม่งั้นคำขอที่ไม่ส่งมาจะเปิดขายของที่ปิดอยู่โดยไม่รู้ตัว
    status: statusSchema,
    /** ค่าที่ได้ตอนโหลด ใช้ตรวจว่ามีคนแก้ไปก่อนหรือไม่ */
    updatedAt: z.iso.datetime().transform((value) => new Date(value)),
    skus: skusSchema(
      skuFields
        .extend({
          status: statusSchema,
          /** ต้องส่งเฉพาะ SKU ที่เพิ่มใหม่หรือนำกลับมา */
          initialStock: skuFields.shape.initialStock.optional(),
        })
        .superRefine(checkSku),
    ),
  })
  .superRefine(checkProduct)

export const getProductsQuerySchema = listQuerySchema
  .pick({ page: true, limit: true })
  .extend({
    search: textSchema().max(200).optional(),
    categoryId: z.uuid().optional(),
    status: statusSchema.optional(),
  })
  .and(sortQuery(productSort))

export type GetProducts = z.infer<typeof getProductsQuerySchema>
export type ProductBody = z.infer<typeof productBodySchema>
export type UpdateProductBody = z.infer<typeof updateProductBodySchema>
