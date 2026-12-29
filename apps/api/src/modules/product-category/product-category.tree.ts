import { Prisma } from "../../../generated/prisma/client"
import { prisma } from "../../lib/prisma"

type Row = Prisma.ProductCategoryGetPayload<{
  select: { id: true; name: true; status: true; parentId: true }
}>

export type CategoryNode = Row & { parent: Row | null; isFirst: boolean; isLast: boolean }

// หมวดที่ sort_order ซ้ำกันต้องได้ลำดับเดิมทุกครั้งที่อ่าน จึงต้องจบด้วย id
export const SIBLING_ORDER = [
  { sortOrder: "asc" },
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.ProductCategoryOrderByWithRelationInput[]

/**
 * ทุกหมวดตามลำดับที่ตั้ง หมวดย่อยต่อจากหมวดหลัก
 * อ่านทั้งหมดเสมอ เพราะ isFirst และ isLast เทียบกับทั้งกลุ่ม ไม่ใช่เฉพาะแถวที่ตรงตัวกรองหรืออยู่ในหน้านั้น
 */
export const readTree = async (): Promise<CategoryNode[]> => {
  const rows = await prisma.productCategory.findMany({
    select: { id: true, name: true, status: true, parentId: true },
    orderBy: SIBLING_ORDER,
  })
  const nodesIn = (parent: Row | null) =>
    rows
      .filter(({ parentId }) => parentId === (parent?.id ?? null))
      .map((row, index, siblings) => ({
        ...row,
        parent,
        isFirst: index === 0,
        isLast: index === siblings.length - 1,
      }))

  return nodesIn(null).flatMap((main) => [main, ...nodesIn(main)])
}

/**
 * ต้องเรียกก่อนอ่านข้อมูลที่ใช้ตัดสินใจ ในทุก transaction ที่เปลี่ยนชั้นหรือลำดับของหมวด
 *
 * ใช้ advisory lock ตัวเดียวทั้งร้าน เพราะกลุ่มหมวดหลักไม่มีแถวแม่ให้ล็อก และการเปลี่ยนหมวดหลักแตะสองกลุ่ม
 * ทุกคนขอล็อกนี้ก่อนล็อกแถว จึงไม่มีทางรอกันเป็นวง
 *
 * ล็อกแถวด้วย เพื่อให้คำขอที่ไม่ผ่านล็อกนี้แต่กำลังอ้างถึงหมวด เช่น การสร้างสินค้า เสร็จก่อนเราตรวจ
 */
export const lockCategories = async (tx: Prisma.TransactionClient, ids: string[] = []) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('product_category.structure'))`
  if (ids.length) {
    await tx.$queryRaw`
      SELECT id FROM product_category WHERE id = ANY(${ids}::uuid[]) ORDER BY id FOR UPDATE
    `
  }
}

export const nextSortOrder = async (tx: Prisma.TransactionClient, parentId: string | null) => {
  const { _max } = await tx.productCategory.aggregate({
    where: { parentId },
    _max: { sortOrder: true },
  })
  return (_max.sortOrder ?? 0) + 1
}

/** ให้ลำดับ 1, 2, 3, … ตาม ids และไม่แตะ updated_at เพราะหมวดข้างเคียงไม่ได้ถูกแก้ */
export const saveOrder = (tx: Prisma.TransactionClient, ids: string[]) =>
  tx.$executeRaw`
    UPDATE product_category AS category
    SET sort_order = ranked.position
    FROM unnest(${ids}::uuid[]) WITH ORDINALITY AS ranked(id, position)
    WHERE category.id = ranked.id AND category.sort_order <> ranked.position
  `
