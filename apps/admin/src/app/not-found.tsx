import type { Metadata } from "next"
import Link from "next/link"
import { SearchX } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = { title: "ไม่พบหน้านี้" }

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <EmptyState
        icon={SearchX}
        title="ไม่พบหน้านี้"
        description="ลิงก์อาจไม่ถูกต้อง หรือหน้านี้ถูกย้ายไปแล้ว"
        action={
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            ไปหน้าแรก
          </Link>
        }
      />
    </main>
  )
}
