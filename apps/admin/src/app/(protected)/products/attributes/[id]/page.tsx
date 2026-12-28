import { VariantAttributeForm } from "@/features/variant-attribute"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/attributes/:id") }

export default async function VariantAttributeEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <VariantAttributeForm id={id} />
}
