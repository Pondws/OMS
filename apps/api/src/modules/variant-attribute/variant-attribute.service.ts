import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import {
  CreateVariantAttribute,
  GetVariantAttribute,
  GetVariantAttributeOptions,
} from "./variant-attribute.schema"

export const variantAttributeService = {
  create: (payload: CreateVariantAttribute) => {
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
      }),

      prisma.variantAttribute.count({
        where,
      }),
    ])

    return {
      data,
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
