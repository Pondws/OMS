import { createColumnHelper } from "@tanstack/react-table"

import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { createModuleConfig } from "@/lib/create-module-config"
import { Helper } from "@/lib/helper-function"

import { ProductTagType } from "./product-tag.types"

const columnHelper = createColumnHelper<DataTableFeatures, ProductTagType.ProductTag>()

export const PRODUCT_TAG = {
  ...createModuleConfig("แท็กสินค้า", "product-tag"),
  columns: columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อแท็กสินค้า",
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
