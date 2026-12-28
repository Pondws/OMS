import { InventoryTable } from "@/features/inventory"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/inventory") }

export default function InventoryTablePage() {
  return <InventoryTable />
}
