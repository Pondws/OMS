"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { Lock } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { buttonVariants } from "@/components/ui/button"
import { useAllowedSinceOpen } from "@/hooks/use-allowed-since-open"
import { useMe } from "@/hooks/use-me"
import { getPageAccess, hasPermission } from "@/lib/permissions"

/** เช็กจาก URL ที่เดียว หน้าใหม่ใน `MODULE_PAGES` จึงถูกเช็กเอง */
export function PermissionGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { data } = useMe()
  const access = getPageAccess(pathname)
  const isAllowed = !access || hasPermission(data?.permissions, access.feature, access.level)
  // รวม id เพราะอีกแท็บอาจล็อกอินเป็นบัญชีอื่นไปแล้ว
  const wasAllowed = useAllowedSinceOpen(`${data?.id} ${pathname}`, isAllowed)

  if (!access || wasAllowed) return children

  const canView = hasPermission(data?.permissions, access.feature, "view")

  return (
    <EmptyState
      icon={Lock}
      title="ไม่มีสิทธิ์"
      description="บัญชีของคุณไม่มีสิทธิ์ใช้หน้านี้ กรุณาติดต่อแอดมินหากต้องใช้งาน"
      action={
        canView && (
          <Link href={access.page.path} className={buttonVariants({ variant: "outline" })}>
            ไปหน้า{access.page.name}
          </Link>
        )
      }
    />
  )
}
