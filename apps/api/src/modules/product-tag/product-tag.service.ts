import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { GetSearchOptions } from "../../shared/schemas/get-search-options"
import { UpdateStatus } from "../../shared/schemas/status"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import { getPaginationMeta } from "../../utils/pagination"
import { findPage } from "../../utils/sorting"
import {
  CreateProductTag,
  DeleteProductTag,
  GetProductTag,
  UpdateProductTag,
} from "./product-tag.schema"
import { productTagSort } from "./product-tag.sort"

const DEFAULT_ORDER = [
  { createdAt: "desc" },
  { id: "desc" },
] satisfies Prisma.ProductTagOrderByWithRelationInput[]

// ถ้าบันทึกพร้อมกันยังหลุดการเช็กนี้ได้ จึงมี unique ในฐานข้อมูลกันอีกชั้น
const assertNameAvailable = async (name: string, exceptId?: string) => {
  const duplicate = await prisma.productTag.findFirst({
    where: { name: equalsInsensitive(name), id: { not: exceptId } },
    select: { id: true },
  })
  if (duplicate) throw new AppError(409, "ชื่อนี้ถูกใช้แล้ว")
}

export const productTagService = {
  create: async (payload: CreateProductTag) => {
    await assertNameAvailable(payload.name)

    return prisma.productTag.create({ data: payload })
  },
  getAll: async (query: GetProductTag) => {
    const { page, limit } = query

    const [data, total] = await Promise.all([
      findPage({
        query,
        columns: productTagSort,
        joins: Prisma.sql`JOIN product_tag ON product_tag.id = matched.id`,
        findIds: () => prisma.productTag.findMany({ select: { id: true }, orderBy: DEFAULT_ORDER }),
        findRows: (args) =>
          prisma.productTag.findMany({
            ...args,
            include: { _count: { select: { products: { where: { deletedAt: null } } } } },
            orderBy: DEFAULT_ORDER,
          }),
      }),

      prisma.productTag.count(),
    ])

    return {
      data: data.map(({ _count, ...item }) => ({ ...item, productCount: _count.products })),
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
              name: containsInsensitive(search),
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
  update: async (id: string, payload: UpdateProductTag) => {
    await assertNameAvailable(payload.name, id)

    return prisma.productTag.update({
      where: {
        id,
      },
      data: payload,
    })
  },
  updateStatus: (id: string, payload: UpdateStatus) => {
    return prisma.productTag.update({ where: { id }, data: payload })
  },
  delete: async (id: string, { detach }: DeleteProductTag) => {
    if (!detach) {
      const products = await prisma.product.count({
        where: { deletedAt: null, tags: { some: { id } } },
      })
      if (products > 0) throw new AppError(409, `มีสินค้า ${products} ชิ้นใช้แท็กนี้อยู่`)
    }

    return prisma.productTag.delete({
      where: {
        id,
      },
    })
  },
}
