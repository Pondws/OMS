import { OrderEditForm } from "@/features/order"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/orders/:id/edit") }

export default async function OrderEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderEditForm key={id} id={id} />
}
