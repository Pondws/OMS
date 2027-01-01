import { productCategoryApi, toCategoryOption } from "@/features/product-category"

/** รวมหมวดที่ปิด เพราะยังมีสินค้าเดิมอยู่ในหมวดนั้นได้ */
export const loadCategoryFilterOptions = async (search: string) =>
  (await productCategoryApi.getOptions({ search, includeInactive: true })).map(toCategoryOption)
