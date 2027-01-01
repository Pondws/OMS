import { SalesReport } from "@/features/report"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/reports/sales") }

export default function SalesReportPage() {
  return <SalesReport />
}
