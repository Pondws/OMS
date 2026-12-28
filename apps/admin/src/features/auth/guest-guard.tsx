"use client"

import { useRouter } from "next/navigation"
import { ReactNode, useEffect } from "react"

import { useMe } from "@/hooks/use-me"

export function GuestGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { data } = useMe()
  const isLoggedIn = !!data?.user

  useEffect(() => {
    if (isLoggedIn) router.replace("/dashboard")
  }, [isLoggedIn, router])

  if (isLoggedIn) return null

  return children
}
