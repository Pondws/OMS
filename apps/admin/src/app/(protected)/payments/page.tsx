import { PaymentTable } from "@/features/payment"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/payments") }

export default function PaymentTablePage() {
  return <PaymentTable />
}
