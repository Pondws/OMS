import type { ProductFormValues, ProductImage } from "./product.schema"
import type { ProductType } from "./product.types"

/** slug จากชื่อสินค้า (a-z, 0-9 และ -) */
export function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "")
}

// ─── API ↔ ฟอร์ม ─────────────────────────────

/** ข้อมูลสินค้าจาก API → ค่าในฟอร์ม */
// TODO: ทำตอน get by id (attributes, imageGroups, skus)
export const toFormValues = (product: ProductType.ProductDetail) => ({
  name: product.name,
  slug: product.slug,
  description: product.description ?? "",
  status: product.status,
  category: { label: product.category.name, value: product.category.id },
  tags: product.tags.map((t) => ({ label: t.name, value: t.id })),
  images: product.images.map((img) => ({ url: img.url, path: img.path })),
})

/** รูปในฟอร์ม → รูปที่ส่งไป API โดยใช้ลำดับใน array เป็น sortOrder (0 = รูปแรก) */
const toImagesPayload = (images: ProductImage[]) =>
  images.map((img, sortOrder) => ({ path: img.path, alt: null, sortOrder }))

/** ค่าในฟอร์ม → body ที่ส่งไป API */
export const toPayload = (v: ProductFormValues): ProductType.ProductForm => ({
  name: v.name,
  slug: v.slug,
  description: v.description || null,
  status: v.status,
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
    initialStock: s.stock,
    weightGrams: s.weightGrams,
    status: s.status,
  })),
})
