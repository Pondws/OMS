import { StaffTable } from "@/features/staff"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/staff") }

export default function StaffTablePage() {
  return <StaffTable />
}
