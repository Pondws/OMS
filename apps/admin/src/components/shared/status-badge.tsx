import type { ReactNode } from "react"
import { CircleCheck, CircleOff, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Status } from "@/types/status-type"

const TONES = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  error: "bg-destructive-soft text-destructive",
  info: "bg-info-soft text-info",
  neutral: "bg-muted text-muted-foreground-strong",
}

type StatusBadgeProps = {
  tone: keyof typeof TONES
  icon: LucideIcon
  children: ReactNode
}

export function StatusBadge({ tone, icon: Icon, children }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-w-24 shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONES[tone],
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {children}
    </span>
  )
}

type ActiveBadgeProps = {
  status: Status
  activeText?: string
  inactiveText?: string
}

export function ActiveBadge({
  status,
  activeText = "เปิดใช้งาน",
  inactiveText = "ปิดใช้งาน",
}: ActiveBadgeProps) {
  return status === "ACTIVE" ? (
    <StatusBadge tone="success" icon={CircleCheck}>
      {activeText}
    </StatusBadge>
  ) : (
    <StatusBadge tone="neutral" icon={CircleOff}>
      {inactiveText}
    </StatusBadge>
  )
}
