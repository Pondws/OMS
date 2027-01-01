import { ProductReport } from "@/features/report"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/reports/products") }

export default function ProductReportPage() {
  return <ProductReport />
}
