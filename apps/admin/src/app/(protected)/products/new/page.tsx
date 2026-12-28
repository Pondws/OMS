import { ProductForm } from "@/features/product"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/new") }

export default function ProductCreatePage() {
  return <ProductForm />
}
