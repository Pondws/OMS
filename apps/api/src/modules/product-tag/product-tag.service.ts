import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { GetSearchOptions } from "../../shared/schemas/get-search-options"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { CreateProductTag, GetProductTag, UpdateProductTag } from "./product-tag.schema"

export const productTagService = {
  create: (payload: CreateProductTag) => {
    return prisma.productTag.create({
      data: payload,
    })
  },
  getAll: async (query: GetProductTag) => {
    const { page, limit } = query
    const { skip, take } = getPagination(page, limit)

    const [data, total] = await Promise.all([
      prisma.productTag.findMany({
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),

      prisma.productTag.count(),
    ])

    return {
      data,
      meta: getPaginationMeta(page, limit, total),
    }
  },
  getById: async (id: string) => {
    const result = await prisma.productTag.findUnique({
      where: {
        id,
      },
    })
    if (!result) throw new AppError(404, "ไม่พบแท็กนี้")

    return result
  },
  getOptions: async (query: GetSearchOptions) => {
    const { search, limit } = query

    const options = await prisma.productTag.findMany({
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
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    })

    const result = options.map((item) => ({
      value: item.id,
      label: item.name,
    }))

    return result
  },
  update: (id: string, payload: UpdateProductTag) => {
    return prisma.productTag.update({
      where: {
        id,
      },
      data: payload,
    })
  },
  delete: (id: string) => {
    return prisma.productTag.delete({
      where: {
        id,
      },
    })
  },
}
