import { Prisma } from "../../../generated/prisma/client"
import { AppError, staleError } from "../../errors/app-error"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import { GetSearchOptions } from "../../shared/schemas/get-search-options"
import { UpdateStatus } from "../../shared/schemas/status"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { inIdOrder, sortedPageIds } from "../../utils/sorting"
import { nextDay } from "../../utils/thai-day"
import {
  CreateProductCategory,
  DeleteProductCategory,
  GetProductCategory,
  GetProductCategoryOptions,
  MoveProductCategory,
  UpdateProductCategory,
} from "./product-category.schema"
import { productCategorySort } from "./product-category.sort"
import {
  lockCategories,
  nextSortOrder,
  readTree,
  saveOrder,
  SIBLING_ORDER,
  type CategoryNode,
} from "./product-category.tree"

const detailArgs = {
  omit: { parentId: true, sortOrder: true },
  include: {
    parent: { select: { id: true, name: true } },
    _count: { select: { children: true } },
  },
} satisfies Prisma.ProductCategoryDefaultArgs

const liveProducts = { products: { where: { deletedAt: null } } }

const listArgs = {
  omit: detailArgs.omit,
  include: {
    parent: detailArgs.include.parent,
    children: { select: { _count: { select: liveProducts } } },
    _count: { select: { children: true, ...liveProducts } },
  },
} satisfies Prisma.ProductCategoryDefaultArgs

const toResponse = <T extends { imagePath: string | null; _count: { children: number } }>({
  imagePath,
  _count,
  ...category
}: T) => ({
  ...category,
  image: imagePath ? { path: imagePath, url: imageUrl(imagePath) } : null,
  childCount: _count.children,
})

const toListItem = (
  { children, ...category }: Prisma.ProductCategoryGetPayload<typeof listArgs>,
  { isFirst, isLast }: CategoryNode,
) => ({
  ...toResponse(category),
  // สินค้าอยู่ได้หมวดเดียว จึงบวกกันได้โดยไม่นับซ้ำ
  productCount: children.reduce(
    (sum, child) => sum + child._count.products,
    category._count.products,
  ),
  isFirst,
  isLast,
})

const SORT_SOURCE = {
  columns: productCategorySort,
  joins: Prisma.sql`
    JOIN product_category AS category ON category.id = matched.id
    LEFT JOIN product_category AS parent ON parent.id = category.parent_id
  `,
}

const includesText = (text: string, search: string) =>
  text.toLowerCase().includes(search.toLowerCase())

// ถ้าบันทึกพร้อมกันยังหลุดการเช็กนี้ได้ จึงมี unique ในฐานข้อมูลกันอีกชั้น
const assertNameAvailable = async (
  name: string,
  exceptId?: string,
  db: Prisma.TransactionClient = prisma,
) => {
  const duplicate = await db.productCategory.findFirst({
    where: { name: equalsInsensitive(name), id: { not: exceptId } },
    select: { id: true },
  })
  if (duplicate) throw new AppError(409, "ชื่อนี้ถูกใช้แล้ว")
}

/** ต้องล็อกหมวดหลักก่อน ไม่งั้นมันอาจกลายเป็นหมวดย่อยหลังตรวจผ่าน แล้วเกิดชั้นที่ 3 */
const assertCanBeParent = async (tx: Prisma.TransactionClient, id: string) => {
  const parent = await tx.productCategory.findUnique({ where: { id }, select: { parentId: true } })
  if (!parent) throw new AppError(400, "ไม่พบหมวดหลักนี้", "parentId")
  if (parent.parentId) {
    throw new AppError(409, "หมวดที่เลือกเป็นหมวดย่อยอยู่แล้ว จึงเป็นหมวดหลักไม่ได้", "parentId")
  }
}

/** ใช้กฎเดียวกับหมวดที่เลือกให้สินค้าใหม่ได้ */
const assertCanReceiveProducts = async (tx: Prisma.TransactionClient, id: string) => {
  const target = await tx.productCategory.findUnique({
    where: { id },
    select: { status: true, parent: { select: { status: true } } },
  })
  if (!target) throw new AppError(400, "ไม่พบหมวดปลายทางนี้", "moveTo")
  if (target.status !== "ACTIVE") throw new AppError(400, "หมวดปลายทางถูกปิดใช้งาน", "moveTo")
  if (target.parent && target.parent.status !== "ACTIVE") {
    throw new AppError(400, "หมวดหลักของหมวดปลายทางถูกปิดใช้งาน", "moveTo")
  }
}

export const productCategoryService = {
  create: async (payload: CreateProductCategory) => {
    const { parentId = null } = payload
    const result = await prisma.$transaction(async (tx) => {
      await lockCategories(tx, parentId ? [parentId] : [])
      await assertNameAvailable(payload.name, undefined, tx)
      if (parentId) await assertCanBeParent(tx, parentId)

      return tx.productCategory.create({
        data: { ...payload, sortOrder: await nextSortOrder(tx, parentId) },
        ...detailArgs,
      })
    })
    return toResponse(result)
  },
  getAll: async (query: GetProductCategory) => {
    const { page, limit, dateType, startDate, endDate, name, status } = query

    const where = {
      ...(name && {
        name: containsInsensitive(name),
      }),

      ...(status && {
        status,
      }),

      ...(startDate && endDate
        ? {
            [dateType]: {
              gte: startDate,
              lt: nextDay(endDate),
            },
          }
        : {}),
    }

    const [tree, matches] = await Promise.all([
      readTree(),
      prisma.productCategory.findMany({ where, select: { id: true } }),
    ])
    const matchedIds = new Set(matches.map(({ id }) => id))
    const matched = tree.filter(({ id }) => matchedIds.has(id)).map(({ id }) => id)

    const { skip, take } = getPagination(page, limit)
    const ids = query.sort.length
      ? await sortedPageIds(matched, SORT_SOURCE, query)
      : matched.slice(skip, skip + take)
    const rows = await prisma.productCategory.findMany({
      where: { id: { in: ids } },
      ...listArgs,
    })
    const nodeOf = new Map(tree.map((node) => [node.id, node]))

    return {
      data: inIdOrder(ids, rows).map((row) => toListItem(row, nodeOf.get(row.id)!)),
      meta: getPaginationMeta(page, limit, matched.length),
    }
  },
  getById: async (id: string) => {
    const result = await prisma.productCategory.findUnique({
      where: {
        id,
      },
      ...detailArgs,
    })
    if (!result) throw new AppError(404, "ไม่พบหมวดหมู่นี้")

    return toResponse(result)
  },
  /**
   * หมวดที่เลือกให้สินค้าได้ ยกเว้นขอรวมหมวดที่ปิด
   * หมวดหลักที่ปิดอยู่นับว่าปิดหมวดย่อยด้วย โดยไม่แก้สถานะของหมวดย่อย
   */
  getOptions: async ({ search = "", limit, includeInactive }: GetProductCategoryOptions) => {
    const tree = await readTree()

    return (
      tree
        .map(({ id, name, status, parent }) => ({
          value: id,
          label: parent ? `${parent.name} › ${name}` : name,
          status: parent?.status === "INACTIVE" ? parent.status : status,
        }))
        .filter(({ status }) => includeInactive || status === "ACTIVE")
        // ค้นจากข้อความเต็ม จึงเจอทั้งชื่อตัวเองและชื่อหมวดหลัก
        .filter(({ label }) => includesText(label, search))
        .slice(0, limit)
    )
  },
  /** หมวดที่มีหมวดย่อยได้ รวมหมวดที่ปิดอยู่ เพื่อเตรียมหมวดไว้ก่อนเปิดใช้งาน */
  getParentOptions: async ({ search = "", limit }: GetSearchOptions) => {
    const tree = await readTree()

    return tree
      .filter(({ name, parent }) => !parent && includesText(name, search))
      .slice(0, limit)
      .map(({ id, name, status }) => ({ value: id, label: name, status }))
  },
  update: async (id: string, { updatedAt, ...payload }: UpdateProductCategory) => {
    const { parentId } = payload
    // id จาก path เป็นตัวพิมพ์ใหญ่ได้ ส่วน parentId ถูกแปลงเป็นตัวเล็กแล้ว
    if (parentId === id.toLowerCase()) throw new AppError(400, "หมวดหลักต้องไม่ใช่ตัวเอง", "parentId")

    const result = await prisma.$transaction(async (tx) => {
      await lockCategories(tx, parentId ? [id, parentId] : [id])
      const current = await tx.productCategory.findUnique({
        where: { id },
        select: { parentId: true, updatedAt: true, _count: { select: { children: true } } },
      })
      if (!current) throw new AppError(404, "ไม่พบหมวดหมู่นี้")
      if (current.updatedAt.getTime() !== updatedAt.getTime()) {
        throw staleError("มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่")
      }
      await assertNameAvailable(payload.name, id, tx)

      const isMoved = parentId !== undefined && parentId !== current.parentId
      if (isMoved && parentId) {
        if (current._count.children) {
          throw new AppError(409, "หมวดนี้มีหมวดย่อยอยู่ จึงเป็นหมวดย่อยไม่ได้", "parentId")
        }
        await assertCanBeParent(tx, parentId)
      }

      return tx.productCategory.update({
        where: { id },
        data: {
          ...payload,
          ...(isMoved && { sortOrder: await nextSortOrder(tx, parentId) }),
          updatedAt: nextUpdatedAt(current.updatedAt),
        },
        ...detailArgs,
      })
    })
    return toResponse(result)
  },
  updateStatus: async (id: string, { status }: UpdateStatus) => {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM product_category WHERE id = ${id}::uuid FOR NO KEY UPDATE`
      const current = await tx.productCategory.findUnique({
        where: { id },
        select: { updatedAt: true },
      })
      if (!current) throw new AppError(404, "ไม่พบหมวดหมู่นี้")

      // ฟอร์มแก้ไขที่เปิดค้างไว้ต้องได้ 409 ไม่งั้นจะบันทึกทับสถานะที่เพิ่งเปลี่ยน
      return tx.productCategory.update({
        where: { id },
        data: { status, updatedAt: nextUpdatedAt(current.updatedAt) },
        ...detailArgs,
      })
    })
    return toResponse(result)
  },
  move: async (id: string, { direction }: MoveProductCategory) => {
    const result = await prisma.$transaction(async (tx) => {
      await lockCategories(tx, [id])
      const category = await tx.productCategory.findUnique({
        where: { id },
        select: { id: true, parentId: true },
      })
      if (!category) throw new AppError(404, "ไม่พบหมวดหมู่นี้")

      const siblings = await tx.productCategory.findMany({
        where: { parentId: category.parentId },
        select: { id: true },
        orderBy: SIBLING_ORDER,
      })
      const ids = siblings.map((sibling) => sibling.id)
      const from = ids.indexOf(category.id)
      const to = direction === "UP" ? from - 1 : from + 1
      if (to >= 0 && to < ids.length) {
        ;[ids[from], ids[to]] = [ids[to], ids[from]]
        // เขียนใหม่ทั้งกลุ่ม เพราะถ้าลำดับเดิมซ้ำกัน การสลับเลขของสองหมวดจะไม่เปลี่ยนอะไร
        await saveOrder(tx, ids)
      }

      return tx.productCategory.findUniqueOrThrow({ where: { id }, ...detailArgs })
    })
    return toResponse(result)
  },
  delete: async (id: string, { moveTo }: DeleteProductCategory) => {
    await prisma.$transaction(async (tx) => {
      await lockCategories(tx, moveTo ? [id, moveTo] : [id])
      const category = await tx.productCategory.findUnique({
        where: { id },
        select: { _count: { select: { children: true } } },
      })
      if (!category) throw new AppError(404, "ไม่พบหมวดหมู่นี้")
      if (category._count.children) throw new AppError(409, "ต้องย้ายหรือลบหมวดย่อยก่อน")

      if (moveTo) {
        // id จาก path เป็นตัวพิมพ์ใหญ่ได้ ส่วน moveTo ถูกแปลงเป็นตัวเล็กแล้ว
        if (moveTo === id.toLowerCase()) {
          throw new AppError(400, "หมวดปลายทางต้องไม่ใช่หมวดที่กำลังลบ", "moveTo")
        }
        await assertCanReceiveProducts(tx, moveTo)
        // ไม่กรอง deletedAt เพราะสินค้าที่ลบแล้วยังอ้างถึงหมวด
        await tx.product.updateMany({ where: { categoryId: id }, data: { categoryId: moveTo } })
      }

      // สินค้าที่ลบแล้วยังอ้างถึงหมวดหมู่ในฐานข้อมูล จึงลบหมวดหมู่ไม่ได้เช่นกัน
      const product = await tx.product.findFirst({
        where: { categoryId: id },
        orderBy: { deletedAt: { sort: "asc", nulls: "first" } },
        select: { deletedAt: true },
      })
      if (product) {
        throw new AppError(
          409,
          product.deletedAt ? "ลบไม่ได้ เพราะยังมีสินค้าที่ลบไปแล้วผูกกับหมวดหมู่นี้" : "ยังมีสินค้าใช้หมวดหมู่นี้อยู่",
          "moveTo",
        )
      }

      await tx.productCategory.delete({ where: { id } })
    })
  },
}
