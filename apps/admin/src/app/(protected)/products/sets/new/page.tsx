import { ProductSetForm } from "@/features/product-set"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/sets/new") }

export default function ProductSetCreatePage() {
  return <ProductSetForm />
}
