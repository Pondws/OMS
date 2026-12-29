import { MovementTable } from "@/features/inventory"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/inventory/movements") }

export default function MovementTablePage() {
  return <MovementTable />
}
