"use client"

import { useEffect, useState, type ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { Toaster } from "sonner"

import { reloadPermissionsOnForbidden } from "@/lib/me-query"
import { shouldRetry } from "@/lib/should-retry"

// กำหนดทั้งสองค่า เพราะ sonner นับมือถือถึง 600px แต่ปุ่มที่ติดด้านล่างแสดงถึง 48rem
const TOAST_OFFSET = { bottom: "var(--toast-offset)" }

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } }),
  )

  useEffect(() => reloadPermissionsOnForbidden(queryClient), [queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
      <Toaster
        position="bottom-center"
        richColors={true}
        offset={TOAST_OFFSET}
        mobileOffset={TOAST_OFFSET}
      />
    </QueryClientProvider>
  )
}
