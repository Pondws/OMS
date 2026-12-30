import { ProductionBoard } from "@/features/production"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/production") }

export default function ProductionPage() {
  return <ProductionBoard />
}
