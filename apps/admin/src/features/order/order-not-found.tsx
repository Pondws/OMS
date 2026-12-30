import Link from "next/link"
import { ArrowLeft, SearchX } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { buttonVariants } from "@/components/ui/button"

import { ORDER } from "./order.const"

export const backToListLink = (
  <Link href={ORDER.path.list} className={buttonVariants({ variant: "outline" })}>
    <ArrowLeft />
    กลับ
  </Link>
)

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
