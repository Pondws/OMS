import { CustomerTable } from "@/features/customer"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/customers") }

export default function CustomerTablePage() {
  return <CustomerTable />
}
