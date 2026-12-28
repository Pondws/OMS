import { ProductCategoryTable } from "@/features/product-category"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/categories") }

export default function ProductCategoryTablePage() {
  return <ProductCategoryTable />
}
