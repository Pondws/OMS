import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import {
  CreateVariantAttribute,
  GetVariantAttribute,
  GetVariantAttributeOptions,
} from "./variant-attribute.schema"

// ถ้าบันทึกพร้อมกันยังหลุดการเช็กนี้ได้ จึงมี unique ในฐานข้อมูลกันอีกชั้น
const assertNameAvailable = async (name: string) => {
  const duplicate = await prisma.variantAttribute.findFirst({
    where: { name: equalsInsensitive(name) },
    select: { id: true },
  })
  if (duplicate) throw new AppError(409, "ชื่อนี้ถูกใช้แล้ว")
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
      include: {
        options: {
          orderBy: {
            sortOrder: "asc",
          },
        },
      },
    })
    if (!result) throw new AppError(404, "ไม่พบตัวเลือกสินค้านี้")

    return result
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
