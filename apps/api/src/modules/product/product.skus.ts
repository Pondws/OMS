import { randomUUID } from "node:crypto"

import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import type { ProductBody, UpdateProductBody } from "./product.schema"

type SkuInput = UpdateProductBody["skus"][number]
type NewSku = ProductBody["skus"][number] & { sortOrder: number }

const currentSkuSelect = {
  id: true,
  sku: true,
  stock: true,
  deletedAt: true,
  lengthCm: true,
  widthCm: true,
  heightCm: true,
  values: { select: { optionId: true } },
} satisfies Prisma.ProductSkuSelect

type CurrentSku = Prisma.ProductSkuGetPayload<{ select: typeof currentSkuSelect }>

const comboOf = (optionIds: string[]) => [...optionIds].sort().join("|")

/** ทุก SKU ของสินค้ารวมที่ลบแล้ว อ่านหลังล็อก เพื่อให้ได้สต็อกที่คนอื่นเพิ่งปรับ */
export const lockSkus = async (tx: Prisma.TransactionClient, productId: string) => {
  await tx.$queryRaw`
    SELECT id FROM product_sku WHERE product_id = ${productId}::uuid ORDER BY id FOR UPDATE
  `
  return tx.productSku.findMany({ where: { productId }, select: currentSkuSelect })
}

/** @param reusedIds SKU ที่กำลังเขียนรหัสใหม่ในคำขอนี้ รหัสเดิมจึงว่าง */
const assertCodesAvailable = async (
  tx: Prisma.TransactionClient,
  codes: string[],
  { productId, reusedIds }: { productId?: string; reusedIds: string[] },
) => {
  const duplicates = await tx.productSku.findMany({
    where: { id: { notIn: reusedIds }, OR: codes.map((sku) => ({ sku: equalsInsensitive(sku) })) },
    select: { productId: true, deletedAt: true, product: { select: { deletedAt: true } } },
  })
  if (!duplicates.length) return

  // SKU ของสินค้านี้ที่ไม่ได้อยู่ใน reusedIds คือที่ลบไปแล้วหรือกำลังลบในคำขอนี้
  const isLive = duplicates.some(
    (s) => s.productId !== productId && !s.deletedAt && !s.product.deletedAt,
  )
  throw new AppError(409, isLive ? "รหัส SKU นี้ถูกใช้แล้ว" : "รหัส SKU นี้เคยใช้กับสินค้าที่ลบไปแล้ว")
}

const insertSkus = async (
  tx: Prisma.TransactionClient,
  { productId, userId, skus }: { productId: string; userId: string; skus: NewSku[] },
) => {
  const rows = skus.map((sku) => ({ ...sku, id: randomUUID() }))
  await tx.productSku.createMany({
    data: rows.map((s) => ({
      id: s.id,
      productId,
      sku: s.sku,
      price: s.price,
      compareAtPrice: s.compareAtPrice ?? null,
      stock: s.initialStock,
      status: s.status,
      sortOrder: s.sortOrder,
      weightGrams: s.weightGrams ?? null,
      lengthCm: s.lengthCm ?? null,
      widthCm: s.widthCm ?? null,
      heightCm: s.heightCm ?? null,
    })),
  })
  await tx.productSkuValue.createMany({
    data: rows.flatMap((s) => s.optionIds.map((optionId) => ({ skuId: s.id, optionId }))),
  })
  await tx.stockMovement.createMany({
    data: rows
      .filter((s) => s.initialStock > 0)
      .map((s) => ({
        skuId: s.id,
        delta: s.initialStock,
        stockAfter: s.initialStock,
        reason: "INITIAL" as const,
        createdById: userId,
      })),
  })
}

export const createSkus = async (
  tx: Prisma.TransactionClient,
  { productId, userId, skus }: { productId: string; userId: string; skus: ProductBody["skus"] },
) => {
  await assertCodesAvailable(
    tx,
    skus.map((s) => s.sku),
    { reusedIds: [] },
  )
  await insertSkus(tx, {
    productId,
    userId,
    skus: skus.map((s, sortOrder) => ({ ...s, sortOrder })),
  })
}

type Match = { input: SkuInput; sortOrder: number; current: CurrentSku }

/** แก้ทุกแถวในคำสั่งเดียว เพราะมีได้ 200 SKU ถ้าแก้ทีละแถวอาจเกินเวลาของ transaction */
const updateSkus = async (tx: Prisma.TransactionClient, matches: Match[]) => {
  if (!matches.length) return

  // unique ตรวจทีละแถว ถ้าไม่ใส่รหัสชั่วคราวก่อน การสลับรหัสของสองแถวจะชนกัน
  const renamedIds = matches
    .filter(({ input, current }) => input.sku !== current.sku)
    .map(({ current }) => current.id)
  await tx.$executeRaw`
    UPDATE product_sku SET sku = id::text WHERE id = ANY(${renamedIds}::uuid[])
  `

  const rows = matches.map(({ input, sortOrder, current }) => ({
    id: current.id,
    sku: input.sku,
    price: input.price,
    compare_at_price: input.compareAtPrice ?? null,
    status: input.status,
    sort_order: sortOrder,
    weight_grams: input.weightGrams ?? null,
    // ฟอร์มไม่มีช่องขนาดกล่อง ถ้าไม่ส่งมาจึงต้องเก็บค่าเดิม
    length_cm: input.lengthCm === undefined ? current.lengthCm : input.lengthCm,
    width_cm: input.widthCm === undefined ? current.widthCm : input.widthCm,
    height_cm: input.heightCm === undefined ? current.heightCm : input.heightCm,
    stock: current.deletedAt ? input.initialStock : null,
  }))
  await tx.$executeRaw`
    UPDATE product_sku AS s
    SET sku = v.sku,
        price = v.price,
        compare_at_price = v.compare_at_price,
        status = v.status,
        sort_order = v.sort_order,
        weight_grams = v.weight_grams,
        length_cm = v.length_cm,
        width_cm = v.width_cm,
        height_cm = v.height_cm,
        stock = COALESCE(v.stock, s.stock),
        deleted_at = NULL
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS v(
      id uuid, sku text, price numeric, compare_at_price numeric, status status, sort_order int,
      weight_grams int, length_cm numeric, width_cm numeric, height_cm numeric, stock int
    )
    WHERE s.id = v.id
  `
}

/**
 * จับคู่ด้วยชุดตัวเลือก เพราะตัวเลือกของ SKU ที่มีประวัติแล้วต้องไม่เปลี่ยนความหมาย
 * SKU ที่ยังขายอยู่ไม่ถูกแตะสต็อก เพราะเลขในฟอร์มอาจเก่ากว่าที่เพิ่งปรับ
 */
export const saveSkus = async (
  tx: Prisma.TransactionClient,
  {
    productId,
    userId,
    current,
    skus,
  }: { productId: string; userId: string; current: CurrentSku[]; skus: SkuInput[] },
) => {
  const currentOf = new Map(current.map((s) => [comboOf(s.values.map((v) => v.optionId)), s]))
  const matches: Match[] = []
  const added: NewSku[] = []
  skus.forEach((input, sortOrder) => {
    const match = currentOf.get(comboOf(input.optionIds))
    const { initialStock } = input
    if (match) matches.push({ input, sortOrder, current: match })
    if (match && !match.deletedAt) return
    if (initialStock === undefined) {
      throw new AppError(400, "กรอกสต็อกเริ่มต้นของ SKU ที่เพิ่มใหม่", `skus.${sortOrder}.initialStock`)
    }
    if (!match) added.push({ ...input, initialStock, sortOrder })
  })

  const matchedIds = matches.map((m) => m.current.id)
  await assertCodesAvailable(
    tx,
    skus.map((s) => s.sku),
    { productId, reusedIds: matchedIds },
  )

  await tx.productSku.updateMany({
    where: { productId, deletedAt: null, id: { notIn: matchedIds } },
    data: { deletedAt: new Date() },
  })
  await updateSkus(tx, matches)
  await tx.stockMovement.createMany({
    data: matches.flatMap(({ input: { initialStock }, current: { id, stock, deletedAt } }) =>
      deletedAt && initialStock !== undefined && initialStock !== stock
        ? [
            {
              skuId: id,
              delta: initialStock - stock,
              stockAfter: initialStock,
              reason: "COUNT_CORRECTION" as const,
              createdById: userId,
            },
          ]
        : [],
    ),
  })
  if (added.length) await insertSkus(tx, { productId, userId, skus: added })
}
