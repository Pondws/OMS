import type { Metadata, Viewport } from "next"
import { IBM_Plex_Sans_Thai, Inter } from "next/font/google"

import "./globals.css"

import { Providers } from "@/components/layout/providers"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  variable: "--font-ibm-plex-sans-thai",
  subsets: ["thai"],
  weight: ["400", "500", "600", "700"],
})

export const metadata: Metadata = {
  title: { template: "%s | ระบบจัดการออเดอร์", default: "ระบบจัดการออเดอร์" },
}

// ปุ่มที่ติดด้านล่างจะอยู่เหนือคีย์บอร์ดบน Android ส่วน Safari ยังไม่รองรับค่านี้
export const viewport: Viewport = { interactiveWidget: "resizes-content" }

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="th" className={`${inter.variable} ${ibmPlexSansThai.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
