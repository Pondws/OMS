import { randomUUID } from "node:crypto"

import { Prisma } from "../../../generated/prisma/client"
import { AppError, staleError } from "../../errors/app-error"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import { UpdateStatus } from "../../shared/schemas/status"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import { getPaginationMeta } from "../../utils/pagination"
import { findPage } from "../../utils/sorting"
import { productInclude, toProductResponse } from "./product.detail"
import { buildProductWhere, productListSelect, toProductListItem } from "./product.list"
import { assertReferences, lockReferences } from "./product.references"
import { GetProducts, ProductBody, UpdateProductBody } from "./product.schema"
import { createSkus, lockSkus, saveSkus } from "./product.skus"
import { productSort } from "./product.sort"

const PRODUCT_NOT_FOUND = "ไม่พบสินค้านี้"

const DEFAULT_ORDER = [
  { updatedAt: "desc" },
  { id: "asc" },
] satisfies Prisma.ProductOrderByWithRelationInput[]

const assertSlugAvailable = async (
  tx: Prisma.TransactionClient,
  slug: string,
  exceptId?: string,
) => {
  const duplicate = await tx.product.findFirst({
    where: { slug, id: { not: exceptId } },
    select: { deletedAt: true },
  })
  if (duplicate) {
    throw new AppError(409, duplicate.deletedAt ? "slug นี้เคยใช้กับสินค้าที่ลบไปแล้ว" : "slug นี้ถูกใช้แล้ว")
  }
}

const assertImagesAvailable = async (
  tx: Prisma.TransactionClient,
  body: Pick<ProductBody, "images" | "imageGroups">,
  exceptId?: string,
) => {
  const paths = [...body.images, ...body.imageGroups.flatMap((g) => g.images)].map((i) => i.path)
  const taken = await tx.productImage.count({
    where: { path: { in: paths }, productId: { not: exceptId } },
  })
  if (taken > 0) throw new AppError(409, "มีรูปที่ถูกใช้กับสินค้าอื่นแล้ว กรุณาอัปโหลดใหม่")
}

const insertAttributes = (
  tx: Prisma.TransactionClient,
  productId: string,
  attributes: ProductBody["attributes"],
) =>
  tx.productAttribute.createMany({
    data: attributes.map(({ attributeId, showImage }, sortOrder) => ({
      productId,
      attributeId,
      showImage,
      sortOrder,
    })),
  })

const insertImages = async (
  tx: Prisma.TransactionClient,
  productId: string,
  { images, imageGroups }: Pick<ProductBody, "images" | "imageGroups">,
) => {
  const groups = imageGroups
    .filter((g) => g.images.length > 0)
    .map((g) => ({ ...g, id: randomUUID() }))
  await tx.productImageGroup.createMany({ data: groups.map(({ id }) => ({ id, productId })) })
  await tx.productImageGroupValue.createMany({
    data: groups.flatMap((g) => g.optionIds.map((optionId) => ({ groupId: g.id, optionId }))),
  })

  const toRow = (img: ProductBody["images"][number], groupId: string | null) => ({
    productId,
    groupId,
    path: img.path,
    url: imageUrl(img.path), // คอลัมน์เดิมยังห้ามว่าง
    alt: img.alt ?? null,
    sortOrder: img.sortOrder,
  })
  await tx.productImage.createMany({
    data: [
      ...images.map((img) => toRow(img, null)),
      ...groups.flatMap((g) => g.images.map((img) => toRow(img, g.id))),
    ],
  })
}

const lockProduct = async (tx: Prisma.TransactionClient, id: string) => {
  await tx.$queryRaw`SELECT id FROM product WHERE id = ${id}::uuid FOR UPDATE`
  const product = await tx.product.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      categoryId: true,
      updatedAt: true,
      tags: { select: { id: true } },
      attributes: { select: { attributeId: true } },
    },
  })
  if (!product) throw new AppError(404, PRODUCT_NOT_FOUND)
  return product
}

export const productService = {
  getAll: async (query: GetProducts) => {
    const where = buildProductWhere(query)

    const [products, total] = await Promise.all([
      findPage({
        query,
        columns: productSort,
        joins: Prisma.sql`
          JOIN product ON product.id = matched.id
          JOIN product_category ON product_category.id = product.category_id
        `,
        findIds: () =>
          prisma.product.findMany({ where, select: { id: true }, orderBy: DEFAULT_ORDER }),
        findRows: (page) =>
          prisma.product.findMany({
            ...page,
            where: { AND: [where, page.where] },
            select: productListSelect,
            orderBy: DEFAULT_ORDER,
          }),
      }),
      prisma.product.count({ where }),
    ])

    return {
      data: products.map(toProductListItem),
      meta: getPaginationMeta(query.page, query.limit, total),
    }
  },
  getById: async (id: string) => {
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: productInclude,
    })
    if (!product) throw new AppError(404, PRODUCT_NOT_FOUND)

    return toProductResponse(product)
  },
  create: async (userId: string, body: ProductBody) => {
    const product = await prisma.$transaction(async (tx) => {
      await lockReferences(tx, body)
      await assertReferences(tx, body)
      await assertSlugAvailable(tx, body.slug)
      await assertImagesAvailable(tx, body)

      const { id } = await tx.product.create({
        data: {
          name: body.name,
          slug: body.slug,
          skuPrefix: body.skuPrefix,
          description: body.description ?? null,
          status: body.status,
          categoryId: body.categoryId,
          tags: { connect: body.tagIds.map((tagId) => ({ id: tagId })) },
        },
        select: { id: true },
      })
      await insertAttributes(tx, id, body.attributes)
      await createSkus(tx, { productId: id, userId, skus: body.skus })
      await insertImages(tx, id, body)

      return tx.product.findUniqueOrThrow({ where: { id }, include: productInclude })
    })

    return toProductResponse(product)
  },
  update: async (userId: string, id: string, body: UpdateProductBody) => {
    const product = await prisma.$transaction(async (tx) => {
      await lockReferences(tx, body)
      const current = await lockProduct(tx, id)
      if (current.updatedAt.getTime() !== body.updatedAt.getTime()) {
        throw staleError("มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่")
      }
      const productId = current.id
      const currentSkus = await lockSkus(tx, productId)
      const liveSkus = currentSkus.filter((s) => !s.deletedAt)

      await assertReferences(tx, body, {
        categoryId: current.categoryId,
        tagIds: new Set(current.tags.map((t) => t.id)),
        attributeIds: new Set(current.attributes.map((a) => a.attributeId)),
        optionIds: new Set(liveSkus.flatMap((s) => s.values.map((v) => v.optionId))),
      })
      await assertSlugAvailable(tx, body.slug, productId)
      await assertImagesAvailable(tx, body, productId)

      await saveSkus(tx, { productId, userId, current: currentSkus, skus: body.skus })
      await tx.productAttribute.deleteMany({ where: { productId } })
      await insertAttributes(tx, productId, body.attributes)
      // ลำดับรูปห้ามซ้ำ จึงลบแล้วสร้างใหม่แทนการแก้ทีละแถว
      await tx.productImage.deleteMany({ where: { productId } })
      await tx.productImageGroup.deleteMany({ where: { productId } })
      await insertImages(tx, productId, body)

      return tx.product.update({
        where: { id: productId },
        data: {
          name: body.name,
          slug: body.slug,
          skuPrefix: body.skuPrefix,
          description: body.description ?? null,
          status: body.status,
          categoryId: body.categoryId,
          tags: { set: body.tagIds.map((tagId) => ({ id: tagId })) },
          updatedAt: nextUpdatedAt(current.updatedAt),
        },
        include: productInclude,
      })
    })

    return toProductResponse(product)
  },
  updateStatus: async (id: string, { status }: UpdateStatus) => {
    const product = await prisma.$transaction(async (tx) => {
      const current = await lockProduct(tx, id)
      if (status === "ACTIVE") {
        const activeSkus = await tx.productSku.count({
          where: { productId: current.id, deletedAt: null, status: "ACTIVE" },
        })
        if (!activeSkus) throw new AppError(409, "ต้องเปิดขาย SKU อย่างน้อย 1 รายการก่อน")
      }

      return tx.product.update({
        where: { id: current.id },
        data: { status, updatedAt: nextUpdatedAt(current.updatedAt) },
        include: productInclude,
      })
    })

    return toProductResponse(product)
  },
  delete: async (id: string) => {
    await prisma.$transaction(async (tx) => {
      const current = await lockProduct(tx, id)
      await tx.product.update({
        where: { id: current.id },
        data: { deletedAt: new Date(), updatedAt: nextUpdatedAt(current.updatedAt) },
      })
    })
  },
}
