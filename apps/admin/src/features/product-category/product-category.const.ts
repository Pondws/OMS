import { createColumnHelper } from "@tanstack/react-table"

import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { createModuleConfig } from "@/lib/create-module-config"
import { Helper } from "@/lib/helper-function"

import { ProductCategoryType } from "./product-category.types"

const columnHelper = createColumnHelper<DataTableFeatures, ProductCategoryType.ProductCategory>()

export const PRODUCT_CATEGORY = {
  ...createModuleConfig("หมวดหมู่สินค้า", "product-category"),
  columns: columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อหมวดหมู่สินค้า",
    }),
    columnHelper.accessor("createdAt", {
      header: "วันที่สร้าง",
      cell: (info) => Helper.formatDate(info.getValue()),
    }),
    columnHelper.accessor("updatedAt", {
      header: "วันที่อัปเดต",
      cell: (info) => Helper.formatDate(info.getValue()),
    }),
  ]),
}
