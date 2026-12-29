import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import { GetSearchOptions } from "../../shared/schemas/get-search-options"
import { UpdateStatus } from "../../shared/schemas/status"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import {
  CreateProductCategory,
  GetProductCategory,
  UpdateProductCategory,
} from "./product-category.schema"

// คอลัมน์ที่ยังไม่เปิดให้ใช้ผ่าน API
const omit = {
  parentId: true,
  sortOrder: true,
} satisfies Prisma.ProductCategoryOmit

const toResponse = <T extends { imagePath: string | null }>({ imagePath, ...category }: T) => ({
  ...category,
  image: imagePath ? { path: imagePath, url: imageUrl(imagePath) } : null,
})

// ถ้าบันทึกพร้อมกันยังหลุดการเช็กนี้ได้ จึงมี unique ในฐานข้อมูลกันอีกชั้น
const assertNameAvailable = async (name: string, exceptId?: string) => {
  const duplicate = await prisma.productCategory.findFirst({
    where: { name: equalsInsensitive(name), id: { not: exceptId } },
    select: { id: true },
  })
  if (duplicate) throw new AppError(409, "ชื่อนี้ถูกใช้แล้ว")
}

export const productCategoryService = {
  create: async (payload: CreateProductCategory) => {
    await assertNameAvailable(payload.name)

    return toResponse(await prisma.productCategory.create({ data: payload, omit }))
  },
  getAll: async (query: GetProductCategory) => {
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
      prisma.productCategory.findMany({
        where,
        skip,
        take,
        orderBy: {
          [dateType]: "desc",
        },
        omit,
        include: { _count: { select: { products: { where: { deletedAt: null } } } } },
      }),

      prisma.productCategory.count({
        where,
      }),
    ])

    return {
      data: data.map(({ _count, ...item }) => ({
        ...toResponse(item),
        productCount: _count.products,
      })),
      meta: getPaginationMeta(page, limit, total),
    }
  },
  getById: async (id: string) => {
    const result = await prisma.productCategory.findUnique({
      where: {
        id,
      },
      omit,
    })
    if (!result) throw new AppError(404, "ไม่พบหมวดหมู่นี้")

    return toResponse(result)
  },
  getOptions: async (query: GetSearchOptions) => {
    const { search, limit } = query

    const options = await prisma.productCategory.findMany({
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
  update: async (id: string, payload: UpdateProductCategory) => {
    await assertNameAvailable(payload.name, id)

    return toResponse(await prisma.productCategory.update({ where: { id }, data: payload, omit }))
  },
  updateStatus: async (id: string, payload: UpdateStatus) => {
    return toResponse(await prisma.productCategory.update({ where: { id }, data: payload, omit }))
  },
  delete: async (id: string) => {
    // สินค้าที่ลบแล้วยังอ้างถึงหมวดหมู่ในฐานข้อมูล จึงลบหมวดหมู่ไม่ได้เช่นกัน
    const product = await prisma.product.findFirst({
      where: { categoryId: id },
      orderBy: { deletedAt: { sort: "asc", nulls: "first" } },
      select: { deletedAt: true },
    })
    if (product) {
      throw new AppError(
        409,
        product.deletedAt ? "ลบไม่ได้ เพราะยังมีสินค้าที่ลบไปแล้วผูกกับหมวดหมู่นี้" : "ยังมีสินค้าใช้หมวดหมู่นี้อยู่",
      )
    }

    const result = await prisma.productCategory.delete({
      where: {
        id,
      },
    })

    return result
  },
}
