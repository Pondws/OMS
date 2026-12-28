import { ProductCategoryForm } from "@/features/product-category"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/categories/new") }

export default function ProductCategoryCreatePage() {
  return <ProductCategoryForm />
}
