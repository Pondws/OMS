"use client"

import { useRef, type ReactNode } from "react"

import { LeaveGuardContext } from "@/hooks/use-leave-guard"

export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  return <LeaveGuardContext value={useRef(null)}>{children}</LeaveGuardContext>
}
