import { OrderCreateForm } from "@/features/order"
import { getPageTitle } from "@/lib/breadcrumbs"

export const metadata = { title: getPageTitle("/orders/new") }

type Props = { searchParams: Promise<{ customerId?: string | string[] }> }

export default async function OrderCreatePage({ searchParams }: Props) {
  const { customerId } = await searchParams
  const id = typeof customerId === "string" ? customerId : undefined
  return <OrderCreateForm key={id} customerId={id} />
}
