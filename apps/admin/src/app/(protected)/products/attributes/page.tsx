import { VariantAttributeTable } from "@/features/variant-attribute"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/attributes") }

export default function VariantAttributeTablePage() {
  return <VariantAttributeTable />
}
