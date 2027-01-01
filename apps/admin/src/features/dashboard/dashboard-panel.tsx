import { useId, type ReactNode } from "react"
import type { UseQueryResult } from "@tanstack/react-query"

import { ErrorState } from "@/components/shared/error-state"
import { Skeleton } from "@/components/ui/skeleton"

type PanelProps = {
  title: string
  action?: ReactNode
  children: ReactNode
}

export function DashboardPanel({ title, action, children }: PanelProps) {
  const titleId = useId()
  return (
    <section
      aria-labelledby={titleId}
      className="min-w-0 space-y-3 rounded-md border bg-card p-4 text-card-foreground"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

type ContentProps<TData> = {
  query: UseQueryResult<TData>
  errorTitle: string
  children: (data: TData) => ReactNode
}

/** แต่ละส่วนโหลดไม่ได้หรือลองใหม่แยกกัน ส่วนอื่นของหน้ายังใช้ได้ */
export function QueryContent<TData>({ query, errorTitle, children }: ContentProps<TData>) {
  const { data, isFetching, refetch } = query
  if (data !== undefined) return children(data)
  if (isFetching) return <PanelSkeleton />
  return <ErrorState title={errorTitle} onRetry={() => void refetch()} />
}

export function PanelSkeleton() {
  return (
    <div role="status" className="skeleton-delay">
      <span className="sr-only">กำลังโหลด</span>
      <Skeleton className="h-16" />
    </div>
  )
}
