import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import { equalsInsensitive } from "../../utils/equals-insensitive"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { buildProductWhere, productListSelect, toProductListItem } from "./product.list"
import { GetProducts, ProductBody } from "./product.schema"

const productInclude = {
  category: { select: { id: true, name: true } },
  tags: { select: { id: true, name: true } },
  attributes: { orderBy: { sortOrder: "asc" } },
  skus: {
    where: { deletedAt: null },
    orderBy: { sortOrder: "asc" },
    omit: { deletedAt: true, sortOrder: true },
    include: { values: { select: { optionId: true } } },
  },
  images: { where: { groupId: null }, orderBy: { sortOrder: "asc" } }, // เฉพาะรูปหลัก
  imageGroups: {
    include: {
      values: { select: { optionId: true } },
      images: { orderBy: { sortOrder: "asc" } },
    },
  },
} satisfies Prisma.ProductInclude

type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof productInclude }>

const toImage = (img: { id: string; path: string; alt: string | null; sortOrder: number }) => ({
  id: img.id,
  path: img.path,
  url: imageUrl(img.path),
  alt: img.alt,
  sortOrder: img.sortOrder,
})

const toProductResponse = ({ skuPrefix: _skuPrefix, ...p }: ProductWithRelations) => ({
  ...p,
  images: p.images.map(toImage),
  imageGroups: p.imageGroups.map((g) => ({
    id: g.id,
    optionIds: g.values.map((v) => v.optionId),
    images: g.images.map(toImage),
  })),
  skus: p.skus.map(({ values, ...s }) => ({
    ...s,
    optionIds: values.map((v) => v.optionId),
  })),
})

export const assertReferences = async (body: ProductBody) => {
  const category = await prisma.productCategory.findUnique({
    where: { id: body.categoryId },
    select: { status: true, parent: { select: { status: true } } },
  })
  if (!category) throw new AppError(400, "ไม่พบหมวดหมู่นี้")
  if (category.status !== "ACTIVE") throw new AppError(400, "หมวดหมู่นี้ถูกปิดใช้งาน")
  if (category.parent && category.parent.status !== "ACTIVE") {
    throw new AppError(400, "หมวดหลักของหมวดหมู่นี้ถูกปิดใช้งาน")
  }

  if (body.tagIds.length) {
    const tags = await prisma.productTag.findMany({
      where: { id: { in: body.tagIds } },
      select: { status: true },
    })
    if (tags.length !== body.tagIds.length) throw new AppError(400, "มีแท็กที่ไม่มีอยู่จริง")
    if (tags.some((t) => t.status !== "ACTIVE")) throw new AppError(400, "มีแท็กที่ถูกปิดใช้งาน")
  }

  if (body.attributes.length) {
    const variantAttributes = await prisma.variantAttribute.findMany({
      where: { id: { in: body.attributes.map((o) => o.attributeId) }, status: "ACTIVE" },
      select: { id: true, options: { select: { id: true } } },
    })

    const valuesOf = new Map(
      variantAttributes.map((a) => [a.id, new Set(a.options.map((o) => o.id))]),
    )

    for (const o of body.attributes) {
      const allowed = valuesOf.get(o.attributeId)
      if (!allowed) throw new AppError(400, "มีตัวเลือกสินค้าที่ไม่มีอยู่จริง หรือถูกปิดใช้งาน")
      if (!o.optionIds.every((id) => allowed.has(id))) {
        throw new AppError(400, "มีค่าที่ไม่ได้อยู่ในตัวเลือกนี้")
      }
    }
  }
}

export const productService = {
  getAll: async (query: GetProducts) => {
    const { skip, take } = getPagination(query.page, query.limit)
    const where = buildProductWhere(query)

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: productListSelect,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        skip,
        take,
      }),
      prisma.product.count({ where }),
    ])

    return {
      data: products.map(toProductListItem),
      meta: getPaginationMeta(query.page, query.limit, total),
    }
  },
  create: async (userId: string, body: ProductBody) => {
    await assertReferences(body)

    const duplicateSku = await prisma.productSku.findFirst({
      where: { OR: body.skus.map((s) => ({ sku: equalsInsensitive(s.sku) })) },
      select: { id: true },
    })
    if (duplicateSku) throw new AppError(409, "รหัส SKU นี้ถูกใช้แล้ว")

    const groups = body.imageGroups.filter((g) => g.images.length > 0)

    const paths = [...body.images, ...groups.flatMap((g) => g.images)].map((i) => i.path)
    const taken = await prisma.productImage.count({ where: { path: { in: paths } } })
    if (taken > 0) throw new AppError(409, "มีรูปที่ถูกใช้กับสินค้าอื่นแล้ว กรุณาอัปโหลดใหม่")

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description ?? null,
          status: body.status,
          categoryId: body.categoryId,
          tags: { connect: body.tagIds.map((id) => ({ id })) },
          attributes: {
            create: body.attributes.map((o, index) => ({
              attributeId: o.attributeId,
              showImage: o.showImage,
              sortOrder: index,
            })),
          },
          skus: {
            create: body.skus.map((s, sortOrder) => ({
              sku: s.sku,
              price: s.price,
              compareAtPrice: s.compareAtPrice ?? null,
              stock: s.initialStock,
              status: s.status,
              sortOrder,
              weightGrams: s.weightGrams ?? null,
              lengthCm: s.lengthCm ?? null,
              widthCm: s.widthCm ?? null,
              heightCm: s.heightCm ?? null,
              values: { create: s.optionIds.map((optionId) => ({ optionId })) },
            })),
          },
          images: {
            create: body.images.map((img) => ({
              path: img.path,
              url: imageUrl(img.path), // คอลัมน์เดิมยังห้ามว่าง
              alt: img.alt ?? null,
              sortOrder: img.sortOrder,
            })),
          },
        },
        select: { id: true, skus: { select: { id: true, stock: true } } },
      })

      await tx.stockMovement.createMany({
        data: created.skus
          .filter((s) => s.stock > 0)
          .map((s) => ({
            skuId: s.id,
            delta: s.stock,
            stockAfter: s.stock,
            reason: "INITIAL" as const,
            createdById: userId,
          })),
      })

      for (const g of groups) {
        await tx.productImageGroup.create({
          data: {
            productId: created.id,
            values: { create: g.optionIds.map((optionId) => ({ optionId })) },
            images: {
              create: g.images.map((img) => ({
                productId: created.id,
                path: img.path,
                url: imageUrl(img.path), // คอลัมน์เดิมยังห้ามว่าง
                alt: img.alt ?? null,
                sortOrder: img.sortOrder,
              })),
            },
          },
        })
      }

      return tx.product.findUniqueOrThrow({
        where: { id: created.id },
        include: productInclude,
      })
    })

    return toProductResponse(product)
  },
}
