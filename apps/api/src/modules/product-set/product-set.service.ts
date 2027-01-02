import { randomUUID } from "node:crypto"

import { Prisma } from "../../../generated/prisma/client"
import { AppError, staleError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import type { UpdateStatus } from "../../shared/schemas/status"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { lockSkus } from "../order/order-content"
import {
  blockersOf,
  productSetSelect,
  toProductSets,
  type ProductSetRow,
} from "./product-set.response"
import { unavailableReason } from "./product-set.rules"
import type { CreateProductSet, GetProductSets, UpdateProductSet } from "./product-set.schema"

type Tx = Prisma.TransactionClient
type Groups = CreateProductSet["groups"]

const SET_NOT_FOUND = "ไม่พบเซ็ตนี้"

const toProductSet = async (set: ProductSetRow) => (await toProductSets([set]))[0]

// ถ้าบันทึกพร้อมกันยังหลุดการเช็กนี้ได้ จึงมี unique ในฐานข้อมูลกันอีกชั้น
const assertNameAvailable = async (tx: Tx, name: string, exceptId?: string) => {
  const duplicate = await tx.productSet.findFirst({
    where: { name: equalsInsensitive(name), deletedAt: null, id: { not: exceptId } },
    select: { id: true },
  })
  if (duplicate) throw new AppError(409, "ชื่อนี้ถูกใช้แล้ว")
}

/** @param currentIds SKU ที่อยู่ในเซ็ตก่อนแก้ไข ใช้ต่อได้แม้ปิดขาย */
const assertSkusUsable = async (tx: Tx, groups: Groups, currentIds = new Set<string>()) => {
  const skus = await lockSkus(
    tx,
    groups.flatMap(({ options }) => options.map(({ skuId }) => skuId)),
  )
  groups.forEach(({ options }, groupIndex) =>
    options.forEach(({ skuId }, index) => {
      const refuse = (message: string) =>
        new AppError(400, message, `groups.${groupIndex}.options.${index}.skuId`)

      const sku = skus.get(skuId)
      if (!sku) throw refuse("ไม่พบสินค้าที่เลือก")
      const reason = unavailableReason(sku)
      if (reason === "DELETED") throw refuse(`"${sku.product.name}" ถูกลบแล้ว กรุณาเอาออกจากเซ็ต`)
      if (reason === "INACTIVE" && !currentIds.has(skuId)) {
        throw refuse(`"${sku.product.name}" ปิดขายอยู่ จึงเพิ่มลงเซ็ตไม่ได้`)
      }
    }),
  )
}

const assertCanOpen = (set: ProductSetRow) => {
  const blockers = blockersOf(set)
  if (!blockers.length) return
  const names = blockers.map(({ groupName, options }) => `"${groupName ?? options[0].productName}"`)
  throw new AppError(409, `เปิดขายเซ็ตไม่ได้ เพราะ ${names.join(", ")} มีของที่ปิดขายหรือลบแล้วจนเลือกไม่ครบ`)
}

const insertGroups = async (tx: Tx, setId: string, groups: Groups) => {
  const rows = groups.map((group) => ({ ...group, id: randomUUID() }))
  await tx.productSetGroup.createMany({
    data: rows.map(({ id, name, pickCount, maxPerOption }, sortOrder) => ({
      id,
      setId,
      name,
      pickCount,
      maxPerOption,
      sortOrder,
    })),
  })
  await tx.productSetOption.createMany({
    data: rows.flatMap(({ id: groupId, options }) =>
      options.map((option, sortOrder) => ({ ...option, groupId, sortOrder })),
    ),
  })
}

/** ล็อกแถวก่อนอ่าน เพื่อให้คนที่บันทึกพร้อมกันรอ แล้วเห็น updatedAt ใหม่ */
const lockSet = async (tx: Tx, id: string) => {
  await tx.$queryRaw`SELECT id FROM product_set WHERE id = ${id}::uuid FOR UPDATE`
  const set = await tx.productSet.findFirst({
    where: { id, deletedAt: null },
    select: productSetSelect,
  })
  if (!set) throw new AppError(404, SET_NOT_FOUND)
  return set
}

export const productSetService = {
  getAll: async ({ page, limit, search, status }: GetProductSets) => {
    const where = {
      deletedAt: null,
      ...(search && { name: containsInsensitive(search) }),
      ...(status && { status }),
    } satisfies Prisma.ProductSetWhereInput

    const [sets, total] = await Promise.all([
      prisma.productSet.findMany({
        where,
        select: productSetSelect,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        ...getPagination(page, limit),
      }),
      prisma.productSet.count({ where }),
    ])
    return { data: await toProductSets(sets), meta: getPaginationMeta(page, limit, total) }
  },
  getById: async (id: string) => {
    const set = await prisma.productSet.findFirst({
      where: { id, deletedAt: null },
      select: productSetSelect,
    })
    if (!set) throw new AppError(404, SET_NOT_FOUND)
    return toProductSet(set)
  },
  create: async ({ groups, ...fields }: CreateProductSet) => {
    const set = await prisma.$transaction(async (tx) => {
      await assertSkusUsable(tx, groups)
      await assertNameAvailable(tx, fields.name)

      const { id } = await tx.productSet.create({ data: fields, select: { id: true } })
      await insertGroups(tx, id, groups)
      return tx.productSet.findUniqueOrThrow({ where: { id }, select: productSetSelect })
    })
    return toProductSet(set)
  },
  update: async (id: string, { groups, updatedAt, ...fields }: UpdateProductSet) => {
    const set = await prisma.$transaction(async (tx) => {
      const current = await lockSet(tx, id)
      if (current.updatedAt.getTime() !== updatedAt.getTime()) {
        throw staleError("มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่")
      }
      const currentIds = current.groups.flatMap(({ options }) => options.map(({ skuId }) => skuId))
      await assertSkusUsable(tx, groups, new Set(currentIds))
      await assertNameAvailable(tx, fields.name, current.id)

      await tx.productSetGroup.deleteMany({ where: { setId: current.id } })
      await insertGroups(tx, current.id, groups)
      const saved = await tx.productSet.update({
        where: { id: current.id },
        data: { ...fields, updatedAt: nextUpdatedAt(current.updatedAt) },
        select: productSetSelect,
      })
      if (current.status === "INACTIVE" && saved.status === "ACTIVE") assertCanOpen(saved)
      return saved
    })
    return toProductSet(set)
  },
  updateStatus: async (id: string, { status }: UpdateStatus) => {
    const set = await prisma.$transaction(async (tx) => {
      const current = await lockSet(tx, id)
      if (status === "ACTIVE") assertCanOpen(current)

      // ฟอร์มแก้ไขที่เปิดค้างไว้ต้องได้ 409 ไม่งั้นจะบันทึกทับสถานะที่เพิ่งเปลี่ยน
      return tx.productSet.update({
        where: { id: current.id },
        data: { status, updatedAt: nextUpdatedAt(current.updatedAt) },
        select: productSetSelect,
      })
    })
    return toProductSet(set)
  },
  delete: async (id: string) => {
    await prisma.$transaction(async (tx) => {
      const current = await lockSet(tx, id)
      await tx.productSet.update({
        where: { id: current.id },
        data: { deletedAt: new Date(), updatedAt: nextUpdatedAt(current.updatedAt) },
      })
    })
  },
}
