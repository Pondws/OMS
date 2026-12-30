import { SearchX } from "lucide-react"

import { BackButton } from "@/components/shared/back-button"
import { EmptyState } from "@/components/shared/empty-state"

import { ORDER } from "./order.const"

export const backToListLink = <BackButton href={ORDER.path.list} />

export function OrderNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="ไม่พบออเดอร์นี้"
      description="ลิงก์อาจไม่ถูกต้อง ลองค้นด้วยเลขออเดอร์ในหน้ารายการ"
      action={backToListLink}
    />
  )
}
