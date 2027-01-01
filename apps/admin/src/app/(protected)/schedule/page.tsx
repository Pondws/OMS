import { ScheduleBoard } from "@/features/schedule"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/schedule") }

export default function SchedulePage() {
  return <ScheduleBoard />
}
