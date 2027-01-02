import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"

type Props = {
  title: string
  /** ไม่มี = แสดงช่วงนั้นอยู่แล้ว */
  onShowLast30Days?: () => void
}

export function ReportEmpty({ title, onShowLast30Days }: Props) {
  return (
    <div className="rounded-md border bg-card">
      <EmptyState
        title={title}
        action={
          onShowLast30Days && (
            <Button type="button" variant="outline" onClick={onShowLast30Days}>
              ดู 30 วันล่าสุด
            </Button>
          )
        }
      />
    </div>
  )
}
