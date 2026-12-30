"use client"

import { useRouter } from "next/navigation"
import { ReactNode, useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { ErrorState } from "@/components/shared/error-state"
import { Loading } from "@/components/shared/loading"
import { useMe } from "@/hooks/use-me"
import { clearSession } from "@/lib/me-query"

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data, isPending, isError, refetch } = useMe()

  const isLoggedOut = !isPending && !isError && !data

  useEffect(() => {
    if (!isLoggedOut) return
    void clearSession(queryClient)
    router.replace("/login")
  }, [isLoggedOut, router, queryClient])

  if (isPending) return <Loading />

  // โหลดซ้ำไม่สำเร็จแต่ยังมีสิทธิ์ชุดเดิม ให้อยู่หน้าเดิมต่อ ไม่งั้นข้อมูลที่กรอกจะหาย
  if (isError && !data) {
    return (
      <div className="flex h-screen items-center justify-center">
        <ErrorState
          title="โหลดสิทธิ์การใช้งานไม่สำเร็จ"
          description="กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง"
          onRetry={refetch}
        />
      </div>
    )
  }

  if (isLoggedOut) return null

  return children
}
