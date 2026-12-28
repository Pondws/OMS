"use client"

import { Noto_Sans_Thai } from "next/font/google"
import { useState } from "react"

import "./globals.css"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { Toaster } from "sonner"

import { shouldRetry } from "@/lib/should-retry"

const noto_sans = Noto_Sans_Thai({
  variable: "--font-noto-sans",
  subsets: ["latin"],
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } }),
  )

  return (
    <html lang="en">
      <body className={`${noto_sans.className}`}>
        <QueryClientProvider client={queryClient}>
          {children}
          <ReactQueryDevtools initialIsOpen={false} />
          <Toaster position="bottom-center" richColors={true} />
        </QueryClientProvider>
      </body>
    </html>
  )
}
