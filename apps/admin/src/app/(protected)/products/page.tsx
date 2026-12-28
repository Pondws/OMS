import { ProductTable } from "@/features/product"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products") }

export default function ProductTablePage() {
  return <ProductTable />
}
