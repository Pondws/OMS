import { TicketPrint } from "@/features/production"

export const metadata = { title: "พิมพ์ใบงาน" }

export default async function TicketPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TicketPrint key={id} id={id} />
}
