import type { Metadata } from "next"

import { GuestGuard } from "@/features/auth"

export const metadata: Metadata = { title: "เข้าสู่ระบบ" }

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <GuestGuard>{children}</GuestGuard>
}
