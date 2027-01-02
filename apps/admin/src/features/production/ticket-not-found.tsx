import { ArrowLeft, SearchX } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { ListLink } from "@/components/shared/list-link"
import { buttonVariants } from "@/components/ui/button"

import { LARGE_BUTTON, PRODUCTION } from "./production.const"

export const backToBoardLink = (
  <ListLink
    href={PRODUCTION.path.list}
    className={buttonVariants({ variant: "outline", className: LARGE_BUTTON })}
  >
    <ArrowLeft />
    กลับ
  </ListLink>
)

export function TicketNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="ไม่พบใบงานนี้"
      description="ออเดอร์อาจถูกยกเลิกหรือเปลี่ยนสถานะไปแล้ว ถ้ากำลังทำอยู่ ให้ถามพนักงานก่อนทำต่อ"
      action={backToBoardLink}
    />
  )
}
