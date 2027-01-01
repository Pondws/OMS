import { Prisma } from "../../../generated/prisma/client"
import { AppError, staleError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { UpdateStatus } from "../../shared/schemas/status"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import { getPaginationMeta } from "../../utils/pagination"
import { findPage } from "../../utils/sorting"
import { nextDay } from "../../utils/thai-day"
import {
  CreateVariantAttribute,
  GetVariantAttribute,
  GetVariantAttributeOptions,
  UpdateVariantAttribute,
} from "./variant-attribute.schema"
import { variantAttributeSort } from "./variant-attribute.sort"

// ถ้าบันทึกพร้อมกันยังหลุดการเช็กนี้ได้ จึงมี unique ในฐานข้อมูลกันอีกชั้น
const assertNameAvailable = async (
  name: string,
  exceptId?: string,
  db: Prisma.TransactionClient = prisma,
) => {
  const duplicate = await db.variantAttribute.findFirst({
    where: { name: equalsInsensitive(name), id: { not: exceptId } },
    select: { id: true },
  })
  if (duplicate) throw new AppError(409, "ชื่อนี้ถูกใช้แล้ว")
}

const assertCodeAvailable = async (
  code: string,
  exceptId?: string,
  db: Prisma.TransactionClient = prisma,
) => {
  const duplicate = await db.variantAttribute.findFirst({
    where: { code, id: { not: exceptId } },
    select: { id: true },
  })
  if (duplicate) throw new AppError(409, "รหัสนี้ถูกใช้แล้ว", "code")
}

// ไม่กรองสินค้าที่ลบแล้วออก เพราะฐานข้อมูลยังอ้างถึงตัวเลือกอยู่
const detailArgs = {
  include: {
    _count: { select: { productAttributes: true } },
    options: {
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { skuValues: true, imageGroupValues: true } } },
    },
  },
} satisfies Prisma.VariantAttributeDefaultArgs

type AttributeDetail = Prisma.VariantAttributeGetPayload<typeof detailArgs>

const isAttributeInUse = ({ _count }: Pick<AttributeDetail, "_count">) =>
  _count.productAttributes > 0

const isInUse = ({ _count }: AttributeDetail["options"][number]) =>
  _count.skuValues + _count.imageGroupValues > 0

const toDetailResponse = ({ _count, ...attribute }: AttributeDetail) => ({
  ...attribute,
  inUse: isAttributeInUse({ _count }),
  options: attribute.options.map((option) => {
    const { _count, ...rest } = option
    return { ...rest, inUse: isInUse(option) }
  }),
})

/**
 * ล็อกแถวก่อนอ่าน เพื่อให้คนที่บันทึกพร้อมกันรอ แล้วเห็น updatedAt ใหม่
 * ล็อกตัวเลือกด้วย เพราะ SKU และกลุ่มรูปที่กำลังบันทึกอ้างถึงแถวของตัวเลือก ถ้าไม่รอจะนับไม่เจอ
 */
const lockForUpdate = async (tx: Prisma.TransactionClient, id: string) => {
  await tx.$queryRaw`SELECT id FROM variant_attribute WHERE id = ${id}::uuid FOR UPDATE`
  await tx.$queryRaw`SELECT id FROM variant_option WHERE attribute_id = ${id}::uuid FOR UPDATE`
  const current = await tx.variantAttribute.findUnique({ where: { id }, ...detailArgs })

  if (!current) throw new AppError(404, "ไม่พบตัวเลือกสินค้านี้")
  return current
}

// รหัสที่ยังว่างเติมได้แม้มีสินค้าใช้อยู่ เพราะยังไม่มีอะไรอ้างถึงรหัสนั้น
const isCodeChanged = (current: { code: string | null }, code: string) =>
  current.code !== null && current.code !== code

const assertCodesUnlocked = (
  current: AttributeDetail,
  { code, options }: Pick<UpdateVariantAttribute, "code" | "options">,
) => {
  if (isAttributeInUse(current) && isCodeChanged(current, code)) {
    throw staleError(`เปลี่ยนรหัสของ "${current.name}" ไม่ได้ เพราะมีสินค้าใช้อยู่`)
  }

  const newCodes = new Map(options.map((option) => [option.id, option.code]))
  const locked = current.options.filter((option) => {
    const newCode = newCodes.get(option.id)
    return newCode !== undefined && isInUse(option) && isCodeChanged(option, newCode)
  })
  if (locked.length) {
    const names = locked.map(({ name }) => `"${name}"`).join(", ")
    throw staleError(`เปลี่ยนรหัสของตัวเลือก ${names} ไม่ได้ เพราะมีสินค้าใช้อยู่`)
  }
}

type OptionRow = {
  id: string
  data: { name: string; code: string; colorHex: string | null; sortOrder: number }
}

/** แก้ทุกแถวในคำสั่งเดียว ถ้าแก้ทีละแถวแล้วฐานข้อมูลตอบช้า อาจเกินเวลาของ transaction */
const updateOptions = async (tx: Prisma.TransactionClient, rows: OptionRow[]) => {
  if (!rows.length) return

  const values = rows.map(
    ({ id, data: { name, code, colorHex, sortOrder } }) =>
      Prisma.sql`(${id}::uuid, ${name}::text, ${code}::text, ${colorHex}::text, ${sortOrder}::int)`,
  )
  // SQL ตรงไม่ผ่าน @updatedAt ของ Prisma จึงต้องใส่ updated_at เอง
  await tx.$executeRaw`
    UPDATE variant_option AS o
    SET name = v.name,
        code = v.code,
        color_hex = v.color_hex,
        sort_order = v.sort_order,
        updated_at = ${new Date()}::timestamp
    FROM (VALUES ${Prisma.join(values)}) AS v(id, name, code, color_hex, sort_order)
    WHERE o.id = v.id
  `
}

const saveOptions = async (
  tx: Prisma.TransactionClient,
  current: AttributeDetail,
  options: UpdateVariantAttribute["options"],
) => {
  const attributeId = current.id
  const keptIds = options.flatMap(({ id }) => id ?? [])
  const kept = new Set(keptIds)
  const existing = new Set(current.options.map(({ id }) => id))
  if (kept.size !== keptIds.length) throw new AppError(400, "มีตัวเลือกที่ส่งซ้ำ")
  if (keptIds.some((id) => !existing.has(id))) {
    throw new AppError(400, "มีตัวเลือกที่ไม่ได้อยู่ในคุณลักษณะนี้")
  }

  const removed = current.options.filter(({ id }) => !kept.has(id))
  const blocked = removed.filter(isInUse)
  if (blocked.length) {
    const names = blocked.map(({ name }) => `"${name}"`).join(", ")
    throw staleError(`ลบ ${names} ไม่ได้ เพราะมีสินค้าใช้อยู่`)
  }
  await tx.variantOption.deleteMany({ where: { id: { in: removed.map(({ id }) => id) } } })

  // unique ตรวจทีละแถว ถ้าไม่ใส่ค่าชั่วคราวก่อน การสลับชื่อหรือรหัสของ S กับ M จะชนกัน
  await tx.$executeRaw`
    UPDATE variant_option SET name = id::text, code = NULL WHERE attribute_id = ${attributeId}::uuid
  `

  const rows = options.map(({ id, name, code, colorHex }, index) => ({
    id,
    data: { name, code, colorHex, sortOrder: index + 1 },
  }))
  await updateOptions(
    tx,
    rows.flatMap(({ id, data }) => (id ? [{ id, data }] : [])),
  )
  await tx.variantOption.createMany({
    data: rows.filter(({ id }) => !id).map(({ data }) => ({ ...data, attributeId })),
  })
}

export const variantAttributeService = {
  create: async (payload: CreateVariantAttribute) => {
    await assertNameAvailable(payload.name)
    await assertCodeAvailable(payload.code)

    const { name, code, status, type, options } = payload

    const result = prisma.variantAttribute.create({
      data: {
        name,
        code,
        status,
        type,
        options: options
          ? {
              create: options.map((option, index) => ({
                name: option.name,
                code: option.code,
                colorHex: option.colorHex || null,
                sortOrder: index + 1,
              })),
            }
          : undefined,
      },
      include: {
        options: {
          orderBy: {
            sortOrder: "asc",
          },
        },
      },
    })

    return result
  },
  getAll: async (query: GetVariantAttribute) => {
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
    const orderBy = [
      { [dateType]: "desc" },
      { id: "desc" },
    ] satisfies Prisma.VariantAttributeOrderByWithRelationInput[]

    const [data, total] = await Promise.all([
      findPage({
        query,
        columns: variantAttributeSort,
        joins: Prisma.sql`JOIN variant_attribute ON variant_attribute.id = matched.id`,
        findIds: () => prisma.variantAttribute.findMany({ where, select: { id: true }, orderBy }),
        findRows: (args) =>
          prisma.variantAttribute.findMany({
            ...args,
            where: { AND: [where, args.where] },
            include: {
              _count: {
                select: {
                  options: true,
                  productAttributes: { where: { product: { deletedAt: null } } },
                },
              },
            },
            orderBy,
          }),
      }),

      prisma.variantAttribute.count({
        where,
      }),
    ])

    return {
      data: data.map(({ _count, ...item }) => ({
        ...item,
        optionCount: _count.options,
        productCount: _count.productAttributes,
      })),
      meta: getPaginationMeta(page, limit, total),
    }
  },
  getById: async (id: string) => {
    const result = await prisma.variantAttribute.findUnique({
      where: {
        id,
      },
      ...detailArgs,
    })
    if (!result) throw new AppError(404, "ไม่พบตัวเลือกสินค้านี้")

    return toDetailResponse(result)
  },
  update: async (id: string, payload: UpdateVariantAttribute) => {
    const { name, code, status, type, options, updatedAt } = payload

    const result = await prisma.$transaction(async (tx) => {
      const current = await lockForUpdate(tx, id)
      if (current.updatedAt.getTime() !== updatedAt.getTime()) {
        throw staleError("มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่")
      }
      assertCodesUnlocked(current, payload)
      await assertNameAvailable(name, id, tx)
      await assertCodeAvailable(code, id, tx)
      await saveOptions(tx, current, options)

      return tx.variantAttribute.update({
        where: { id },
        data: {
          name,
          code,
          status,
          type,
          updatedAt: nextUpdatedAt(current.updatedAt),
        },
        ...detailArgs,
      })
    })

    return toDetailResponse(result)
  },
  updateStatus: (id: string, { status }: UpdateStatus) => {
    return prisma.$transaction(async (tx) => {
      const current = await lockForUpdate(tx, id)
      // ฟอร์มแก้ไขที่เปิดค้างไว้ต้องได้ 409 ไม่งั้นจะบันทึกทับสถานะที่เพิ่งเปลี่ยน
      return tx.variantAttribute.update({
        where: { id },
        data: { status, updatedAt: nextUpdatedAt(current.updatedAt) },
      })
    })
  },
  delete: async (id: string) => {
    // สินค้าที่ลบแล้วยังอ้างถึงคุณลักษณะในฐานข้อมูล จึงลบคุณลักษณะไม่ได้เช่นกัน
    const where = { attributes: { some: { attributeId: id } } }
    const liveCount = await prisma.product.count({ where: { ...where, deletedAt: null } })
    if (liveCount > 0) throw new AppError(409, `มีสินค้า ${liveCount} ชิ้นใช้คุณลักษณะนี้อยู่`)
    if (await prisma.product.findFirst({ where, select: { id: true } })) {
      throw new AppError(409, "ลบไม่ได้ เพราะยังมีสินค้าที่ลบไปแล้วผูกกับคุณลักษณะนี้")
    }
    // เอาคุณลักษณะออกจากสินค้าแล้ว แต่ SKU เดิมที่ลบไปยังเก็บตัวเลือกไว้
    const usedBySku = await prisma.productSkuValue.findFirst({
      where: { option: { attributeId: id } },
      select: { skuId: true },
    })
    if (usedBySku) {
      throw new AppError(409, "ลบไม่ได้ เพราะยังมี SKU ที่ลบไปแล้วผูกกับคุณลักษณะนี้")
    }

    // ตัวเลือกถูกลบตามด้วย cascade ถ้ามีสินค้าเพิ่งเลือกใช้ foreign key จะกันไว้
    await prisma.variantAttribute.delete({ where: { id } })
  },
  getOptions: async (query: GetVariantAttributeOptions) => {
    const { search } = query

    const options = await prisma.variantAttribute.findMany({
      where: {
        status: "ACTIVE",
        ...(search
          ? {
              name: containsInsensitive(search),
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        options: {
          select: {
            id: true,
            name: true,
            code: true,
            colorHex: true,
          },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: { name: "asc" },
      take: 10,
    })

    const result = options.map((item) => ({
      value: item.id,
      label: item.name,
      data: item,
    }))

    return result
  },
}
