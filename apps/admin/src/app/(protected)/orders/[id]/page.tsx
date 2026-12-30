import { OrderDetail } from "@/features/order"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/orders/:id") }

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderDetail key={id} id={id} />
}
