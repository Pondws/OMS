import { ProductSetForm } from "@/features/product-set"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/sets/:id") }

export default async function ProductSetEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ProductSetForm id={id} />
}
