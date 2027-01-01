import { Dashboard } from "@/features/dashboard"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/dashboard") }

export default function DashboardPage() {
  return <Dashboard />
}
