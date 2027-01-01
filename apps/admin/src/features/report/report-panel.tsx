import { useId, type ReactNode } from "react"

type Props = {
  title: string
  action?: ReactNode
  children: ReactNode
}

export function ReportPanel({ title, action, children }: Props) {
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
