import { ProductSetList } from "@/features/product-set"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/sets") }

export default function ProductSetListPage() {
  return <ProductSetList />
}
