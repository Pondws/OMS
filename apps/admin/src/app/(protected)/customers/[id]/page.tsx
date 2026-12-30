import { CustomerDetail } from "@/features/customer"
import { CustomerOrders } from "@/features/order"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/customers/:id") }

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <CustomerDetail key={id} id={id} orders={<CustomerOrders customerId={id} />} />
}
