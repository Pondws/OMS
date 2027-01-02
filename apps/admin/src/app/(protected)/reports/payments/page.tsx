import { PaymentReport } from "@/features/report"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/reports/payments") }

export default function PaymentReportPage() {
  return <PaymentReport />
}
