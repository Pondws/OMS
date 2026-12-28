import type { Status } from "@/types/status-type"

export function StatusBadge({ status }: { status: Status }) {
  return status === "ACTIVE" ? (
    <span className="rounded-md border border-green-200 bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
      เปิดใช้งาน
    </span>
  ) : (
    <span className="rounded-md border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      ปิดใช้งาน
    </span>
  )
}
