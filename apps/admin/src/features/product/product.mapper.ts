import { buildImageGroups } from "./product-sku"
import type { ProductFormValues, ProductImage } from "./product.schema"
import type { ProductType } from "./product.types"

const toFormImages = (images: ProductType.ProductDetail["images"]) =>
  images.map(({ url, path, alt }) => ({ url, path, alt }))

export const toFormValues = (product: ProductType.ProductDetail): ProductFormValues => {
  const used = new Set(product.skus.flatMap((s) => s.optionIds))
  const attributes = product.attributes.map(({ options, ...attribute }) => ({
    ...attribute,
    options: options.map(({ id, name, code, colorHex }) => ({ id, name, code, colorHex })),
    selectedOptionIds: options.filter((o) => used.has(o.id)).map((o) => o.id),
  }))

  // API ไม่รับประกันลำดับของตัวเลือก จึงเรียงตามคุณลักษณะให้เหมือนแถวที่ฟอร์มสร้าง
  const order = attributes.flatMap((a) => a.options.map((o) => o.id))
  const sortOptionIds = (ids: string[]) =>
    [...ids].sort((a, b) => order.indexOf(a) - order.indexOf(b))
  const compareOptionIds = (a: string[], b: string[]) => {
    const i = a.findIndex((id, index) => id !== b[index])
    return i === -1 ? 0 : order.indexOf(a[i]) - order.indexOf(b[i])
  }

  return {
    name: product.name,
    slug: product.slug,
    slugEdited: false,
    skuPrefix: product.skuPrefix ?? "",
    updatedAt: product.updatedAt,
    description: product.description ?? "",
    status: product.status,
    category: { label: product.category.name, value: product.category.id },
    tags: product.tags.map((t) => ({ label: t.name, value: t.id })),
    images: toFormImages(product.images),
    attributes,
    imageGroups: buildImageGroups(
      attributes,
      product.imageGroups.map((g) => ({
        optionIds: sortOptionIds(g.optionIds),
        images: toFormImages(g.images),
      })),
    ),
    skus: product.skus
      .map((s) => ({
        id: s.id,
        optionIds: sortOptionIds(s.optionIds),
        sku: s.sku,
        skuEdited: false,
        price: s.price,
        compareAtPrice: s.compareAtPrice ?? "",
        stock: s.stock,
        weightGrams: s.weightGrams,
        status: s.status,
      }))
      .sort((a, b) => compareOptionIds(a.optionIds, b.optionIds)),
  }
}

/** รูปในฟอร์ม → รูปที่ส่งไป API โดยใช้ลำดับใน array เป็น sortOrder (0 = รูปแรก) */
const toImagesPayload = (images: ProductImage[]) =>
  images.map((img, sortOrder) => ({ path: img.path, alt: img.alt ?? null, sortOrder }))

export const toPayload = (v: ProductFormValues): ProductType.ProductForm => ({
  name: v.name,
  slug: v.slug,
  skuPrefix: v.skuPrefix || null,
  description: v.description || null,
  status: v.status,
  updatedAt: v.updatedAt,
  categoryId: v.category!.value,
  tagIds: v.tags.map((t) => t.value),
  images: toImagesPayload(v.images),
  attributes: v.attributes.map((o) => ({
    attributeId: o.attributeId,
    showImage: o.showImage,
    optionIds: o.selectedOptionIds,
  })),
  // กลุ่มที่ไม่มีรูปไม่ต้องส่ง หน้าร้านจะใช้รูปหลักแทน
  imageGroups: v.imageGroups
    .filter((g) => g.images.length > 0)
    .map((g) => ({ optionIds: g.optionIds, images: toImagesPayload(g.images) })),
  skus: v.skus.map((s) => ({
    optionIds: s.optionIds,
    sku: s.sku,
    price: s.price,
    compareAtPrice: s.compareAtPrice || null,
    ...(!s.id && { initialStock: s.stock }),
    weightGrams: s.weightGrams,
    status: s.status,
  })),
})
