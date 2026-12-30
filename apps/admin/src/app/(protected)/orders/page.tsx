import { OrderTable } from "@/features/order"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/orders") }

export default function OrderTablePage() {
  return <OrderTable />
}
