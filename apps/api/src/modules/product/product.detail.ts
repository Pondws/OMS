import { Prisma } from "../../../generated/prisma/client"
import { imageUrl } from "../../lib/image-storage"

export const productInclude = {
  category: { select: { id: true, name: true } },
  tags: { select: { id: true, name: true } },
  attributes: {
    orderBy: { sortOrder: "asc" },
    select: {
      attributeId: true,
      showImage: true,
      attribute: {
        select: {
          name: true,
          status: true,
          options: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, name: true, code: true, colorHex: true },
          },
        },
      },
    },
  },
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

export const toProductResponse = ({ skuPrefix: _skuPrefix, ...p }: ProductWithRelations) => ({
  ...p,
  attributes: p.attributes.map(({ attributeId, showImage, attribute }) => ({
    attributeId,
    name: attribute.name,
    status: attribute.status,
    showImage,
    options: attribute.options,
  })),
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
