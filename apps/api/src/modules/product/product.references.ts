import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import type { ProductBody } from "./product.schema"

type References = Pick<ProductBody, "categoryId" | "tagIds" | "attributes">

/** ของที่สินค้าใช้อยู่ก่อนแก้ไข ใช้ต่อได้แม้ถูกปิดใช้งาน */
export type CurrentReferences = {
  categoryId: string
  tagIds: Set<string>
  attributeIds: Set<string>
  optionIds: Set<string>
}

const NO_REFERENCES: CurrentReferences = {
  categoryId: "",
  tagIds: new Set(),
  attributeIds: new Set(),
  optionIds: new Set(),
}

const lockRows = async (tx: Prisma.TransactionClient, table: string, ids: string[]) => {
  if (!ids.length) return
  const from = Prisma.raw(table)
  // seen อ่านจาก snapshot ตอนเริ่มคำสั่ง ส่วน locked คือแถวที่ยังอยู่หลังรอล็อก ถ้าน้อยกว่าแปลว่าถูกลบระหว่างที่รอ
  const [{ seen, locked }] = await tx.$queryRaw<{ seen: number; locked: number }[]>`
    WITH locked AS (
      SELECT id FROM ${from} WHERE id = ANY(${ids}::uuid[]) ORDER BY id FOR KEY SHARE
    )
    SELECT
      (SELECT count(*)::int FROM ${from} WHERE id = ANY(${ids}::uuid[])) AS seen,
      (SELECT count(*)::int FROM locked) AS locked
  `
  if (locked < seen) {
    throw new AppError(409, "หมวดหมู่ แท็ก หรือตัวเลือกที่เลือกเพิ่งถูกลบ กรุณาเลือกใหม่")
  }
}

/**
 * กันไม่ให้ของที่เลือกถูกลบจนกว่าจะบันทึกเสร็จ ต้องเรียกเป็นอย่างแรกใน transaction
 * การลบหมวดล็อกหมวดก่อนสินค้า และการแก้คุณลักษณะล็อกคุณลักษณะก่อนตัวเลือก ถ้าสลับลำดับจะรอกันเป็นวง
 */
export const lockReferences = async (tx: Prisma.TransactionClient, body: References) => {
  await lockRows(tx, "product_category", [body.categoryId])
  await lockRows(tx, "product_tag", body.tagIds)
  await lockRows(
    tx,
    "variant_attribute",
    body.attributes.map((a) => a.attributeId),
  )
  await lockRows(
    tx,
    "variant_option",
    body.attributes.flatMap((a) => a.optionIds),
  )
}

const assertCategory = async (tx: Prisma.TransactionClient, id: string, currentId: string) => {
  const category = await tx.productCategory.findUnique({
    where: { id },
    select: { status: true, parent: { select: { status: true } } },
  })
  if (!category) throw new AppError(400, "ไม่พบหมวดหมู่นี้")
  if (id === currentId) return
  if (category.status !== "ACTIVE") throw new AppError(400, "หมวดหมู่นี้ถูกปิดใช้งาน")
  if (category.parent && category.parent.status !== "ACTIVE") {
    throw new AppError(400, "หมวดหลักของหมวดหมู่นี้ถูกปิดใช้งาน")
  }
}

const assertTags = async (
  tx: Prisma.TransactionClient,
  tagIds: string[],
  currentIds: Set<string>,
) => {
  if (!tagIds.length) return
  const tags = await tx.productTag.findMany({
    where: { id: { in: tagIds } },
    select: { id: true, status: true },
  })
  if (tags.length !== tagIds.length) throw new AppError(400, "มีแท็กที่ไม่มีอยู่จริง")
  if (tags.some((t) => t.status !== "ACTIVE" && !currentIds.has(t.id))) {
    throw new AppError(400, "มีแท็กที่ถูกปิดใช้งาน")
  }
}

const assertAttributes = async (
  tx: Prisma.TransactionClient,
  attributes: References["attributes"],
  current: CurrentReferences,
) => {
  if (!attributes.length) return
  const rows = await tx.variantAttribute.findMany({
    where: { id: { in: attributes.map((a) => a.attributeId) } },
    select: { id: true, status: true, options: { select: { id: true } } },
  })
  const rowOf = new Map(rows.map((row) => [row.id, row]))

  for (const { attributeId, optionIds } of attributes) {
    const row = rowOf.get(attributeId)
    const isActive = row?.status === "ACTIVE"
    if (!row || (!isActive && !current.attributeIds.has(attributeId))) {
      throw new AppError(400, "มีตัวเลือกสินค้าที่ไม่มีอยู่จริง หรือถูกปิดใช้งาน")
    }
    const allowed = new Set(row.options.map((o) => o.id))
    if (!optionIds.every((id) => allowed.has(id))) {
      throw new AppError(400, "มีค่าที่ไม่ได้อยู่ในตัวเลือกนี้")
    }
    if (!isActive && !optionIds.every((id) => current.optionIds.has(id))) {
      throw new AppError(400, "เลือกตัวเลือกเพิ่มจากคุณลักษณะที่ถูกปิดใช้งานไม่ได้")
    }
  }
}

export const assertReferences = async (
  tx: Prisma.TransactionClient,
  body: References,
  current = NO_REFERENCES,
) => {
  await assertCategory(tx, body.categoryId, current.categoryId)
  await assertTags(tx, body.tagIds, current.tagIds)
  await assertAttributes(tx, body.attributes, current)
}
