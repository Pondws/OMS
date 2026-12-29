import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { UpdateStatus } from "../../shared/schemas/status"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import {
  CreateVariantAttribute,
  GetVariantAttribute,
  GetVariantAttributeOptions,
  UpdateVariantAttribute,
} from "./variant-attribute.schema"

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

// คอลัมน์ที่ยังไม่เปิดให้ใช้ผ่าน API
const omit = { code: true } as const

// ไม่กรองสินค้าที่ลบแล้วออก เพราะฐานข้อมูลยังอ้างถึงตัวเลือกอยู่
const detailArgs = {
  omit,
  include: {
    options: {
      omit,
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { skuValues: true, imageGroupValues: true } } },
    },
  },
} satisfies Prisma.VariantAttributeDefaultArgs

type AttributeDetail = Prisma.VariantAttributeGetPayload<typeof detailArgs>

const isInUse = ({ _count }: AttributeDetail["options"][number]) =>
  _count.skuValues + _count.imageGroupValues > 0

const toDetailResponse = (attribute: AttributeDetail) => ({
  ...attribute,
  options: attribute.options.map((option) => {
    const { _count, ...rest } = option
    return { ...rest, inUse: isInUse(option) }
  }),
})

/** ล็อกแถวก่อนอ่าน เพื่อให้คนที่บันทึกพร้อมกันรอ แล้วเห็น updatedAt ใหม่ */
const lockForUpdate = async (tx: Prisma.TransactionClient, id: string) => {
  await tx.$queryRaw`SELECT id FROM variant_attribute WHERE id = ${id}::uuid FOR UPDATE`
  const current = await tx.variantAttribute.findUnique({ where: { id }, ...detailArgs })

  if (!current) throw new AppError(404, "ไม่พบตัวเลือกสินค้านี้")
  return current
}

// ต้องมากกว่าค่าเดิมเสมอ แม้นาฬิกาแต่ละเครื่องไม่ตรงกัน ไม่งั้นตรวจไม่พบว่ามีคนแก้ไปแล้ว
const nextUpdatedAt = (current: Date) => new Date(Math.max(Date.now(), current.getTime() + 1))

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
    throw new AppError(409, `ลบ ${names} ไม่ได้ เพราะมีสินค้าใช้อยู่`)
  }
  await tx.variantOption.deleteMany({ where: { id: { in: removed.map(({ id }) => id) } } })

  // unique ตรวจทีละแถว ถ้าไม่ใส่ชื่อชั่วคราวก่อน การสลับชื่อ S กับ M จะชนกัน
  await tx.$executeRaw`
    UPDATE variant_option SET name = id::text WHERE attribute_id = ${attributeId}::uuid
  `

  const rows = options.map(({ id, name, colorHex }, index) => ({
    id,
    data: { name, colorHex, sortOrder: index + 1 },
  }))
  for (const { id, data } of rows) {
    if (id) await tx.variantOption.update({ where: { id }, data })
  }
  await tx.variantOption.createMany({
    data: rows.filter(({ id }) => !id).map(({ data }) => ({ ...data, attributeId })),
  })
}

export const variantAttributeService = {
  create: async (payload: CreateVariantAttribute) => {
    await assertNameAvailable(payload.name)

    const { name, status, type, options } = payload

    const result = prisma.variantAttribute.create({
      data: {
        name,
        status,
        type,
        options: options
          ? {
              create: options.map((option, index) => ({
                name: option.name,
                colorHex: option.colorHex || null,
                sortOrder: index + 1,
              })),
            }
          : undefined,
      },
      omit,
      include: {
        options: {
          omit,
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

    const { skip, take } = getPagination(page, limit)

    const where = {
      ...(name && {
        name: {
          contains: name,
          mode: "insensitive" as const,
        },
      }),

      ...(status && {
        status,
      }),

      ...(startDate && endDate
        ? {
            [dateType]: {
              gte: startDate,
              lte: endDate,
            },
          }
        : {}),
    }

    const [data, total] = await Promise.all([
      prisma.variantAttribute.findMany({
        where,
        skip,
        take,
        orderBy: {
          [dateType]: "desc",
        },
        omit,
        include: {
          _count: {
            select: {
              options: true,
              productAttributes: { where: { product: { deletedAt: null } } },
            },
          },
        },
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
    const { name, status, type, options, updatedAt } = payload

    const result = await prisma.$transaction(async (tx) => {
      const current = await lockForUpdate(tx, id)
      if (current.updatedAt.getTime() !== updatedAt.getTime()) {
        throw new AppError(409, "มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่")
      }
      await assertNameAvailable(name, id, tx)
      await saveOptions(tx, current, options)

      return tx.variantAttribute.update({
        where: { id },
        data: {
          name,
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
        omit,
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
              name: {
                contains: search,
                mode: "insensitive",
              },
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
