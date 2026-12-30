"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { Toaster } from "sonner"

import { reloadPermissionsOnForbidden } from "@/lib/me-query"
import { shouldRetry } from "@/lib/should-retry"

// กำหนดทั้งสองค่า เพราะ sonner นับมือถือถึง 600px แต่ปุ่มที่ติดด้านล่างแสดงถึง 48rem
const TOAST_OFFSET = { bottom: "var(--toast-offset)" }

const TOAST_STYLE = {
  // sonner กำหนดฟอนต์ของตัวเอง ซึ่งไม่มีฟอนต์ไทยของระบบ
  fontFamily: "inherit",
  "--normal-bg": "var(--foreground)",
  "--normal-border": "var(--foreground)",
  "--normal-text": "#ffffff",
  "--success-bg": "var(--success)",
  "--success-border": "var(--success)",
  "--success-text": "#ffffff",
  "--error-bg": "var(--destructive)",
  "--error-border": "var(--destructive)",
  "--error-text": "#ffffff",
  "--warning-bg": "var(--warning)",
  "--warning-border": "var(--warning)",
  "--warning-text": "#ffffff",
  "--info-bg": "var(--info)",
  "--info-border": "var(--info)",
  "--info-text": "#ffffff",
} as CSSProperties

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } }),
  )

  useEffect(() => reloadPermissionsOnForbidden(queryClient), [queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* มุมขวาล่างมีปุ่มของใบงาน ส่วนมุมขวาบนมีปุ่มปิดของแผงด้านข้าง */}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="top-left" />
      <Toaster
        position="bottom-center"
        richColors={true}
        style={TOAST_STYLE}
        toastOptions={{ style: { fontSize: "0.875rem" } }}
        offset={TOAST_OFFSET}
        mobileOffset={TOAST_OFFSET}
      />
    </QueryClientProvider>
  )
}
