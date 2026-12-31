import { TicketDetail } from "@/features/production"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/production/:id") }

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TicketDetail key={id} id={id} />
}
