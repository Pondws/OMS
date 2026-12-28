import { VariantAttributeForm } from "@/features/variant-attribute"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/attributes/new") }

export default function VariantAttributeCreatePage() {
  return <VariantAttributeForm />
}
