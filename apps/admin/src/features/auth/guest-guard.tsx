"use client"

import { useRouter } from "next/navigation"
import { ReactNode, useEffect } from "react"

import { useMe } from "@/hooks/use-me"
import { START_PAGE } from "@/lib/start-page"

export function GuestGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { data } = useMe()
  const isLoggedIn = !!data?.user

  useEffect(() => {
    if (isLoggedIn) router.replace(START_PAGE)
  }, [isLoggedIn, router])

  if (isLoggedIn) return null

  return children
}
