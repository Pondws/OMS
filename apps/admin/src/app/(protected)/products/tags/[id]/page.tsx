import { ProductTagForm } from "@/features/product-tag"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/tags/:id") }

export default async function ProductTagEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ProductTagForm id={id} />
}
