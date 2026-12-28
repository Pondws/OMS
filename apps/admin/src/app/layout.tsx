"use client"

import { IBM_Plex_Sans_Thai, Inter } from "next/font/google"
import { useState } from "react"

import "./globals.css"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { Toaster } from "sonner"

import { shouldRetry } from "@/lib/should-retry"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  variable: "--font-ibm-plex-sans-thai",
  subsets: ["thai"],
  weight: ["400", "500", "600", "700"],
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
    <html lang="th" className={`${inter.variable} ${ibmPlexSansThai.variable}`}>
      <body>
        <QueryClientProvider client={queryClient}>
          {children}
          <ReactQueryDevtools initialIsOpen={false} />
          <Toaster position="bottom-center" richColors={true} />
        </QueryClientProvider>
      </body>
    </html>
  )
}
