import { ProductTagForm } from "@/features/product-tag"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/tags/new") }

export default function ProductTagCreatePage() {
  return <ProductTagForm />
}
