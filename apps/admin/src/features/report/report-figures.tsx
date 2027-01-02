import { getComparisonText } from "./report.display"
import type { ReportType } from "./report.types"

type Props = {
  figures: { label: string; value: string; change: string }[]
  previousRange: ReportType.PreviousRange
}

export function ReportFigures({ figures, previousRange }: Props) {
  return (
    <div className="space-y-2">
      <dl className="grid auto-cols-fr gap-4 sm:grid-cols-2 xl:grid-flow-col xl:grid-cols-none">
        {figures.map(({ label, value, change }) => (
          <div key={label} className="min-w-0 rounded-md border bg-card p-4">
            <dt className="text-sm text-muted-foreground-strong">{label}</dt>
            <dd className="text-2xl font-bold wrap-anywhere">{value}</dd>
            <dd className="text-sm">{change}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground-strong">{getComparisonText(previousRange)}</p>
    </div>
  )
}
