import { ProductTagTable } from "@/features/product-tag"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/tags") }

export default function ProductTagTablePage() {
  return <ProductTagTable />
}
