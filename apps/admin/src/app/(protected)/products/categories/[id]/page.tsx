import { ProductCategoryForm } from "@/features/product-category"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/products/categories/:id") }

export default async function ProductCategoryEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ProductCategoryForm id={id} />
}
