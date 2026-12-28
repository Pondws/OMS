"use client"

import { useRouter } from "next/navigation"
import { ReactNode, useEffect } from "react"

import { ErrorState } from "@/components/shared/error-state"
import { Loading } from "@/components/shared/loading"
import { useMe } from "@/hooks/use-me"

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { data, isPending, isError, refetch } = useMe()

  const isLoggedOut = !isPending && !isError && !data?.user

  useEffect(() => {
    if (isLoggedOut) router.replace("/login")
  }, [isLoggedOut, router])

  if (isPending) return <Loading />

  if (isError) {
    return (
      <div className="flex h-screen items-center justify-center">
        <ErrorState
          title="เชื่อมต่อเซิร์ฟเวอร์ไม่ได้"
          description="กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง"
          onRetry={refetch}
        />
      </div>
    )
  }

  if (isLoggedOut) return null

  return children
}
