import { OldDataNotice } from "@/components/shared/old-data-notice"
import { formatThaiDateTime } from "@/lib/day"

type Props = {
  dataUpdatedAt: number
  warning: string
  isLoading: boolean
  onRetry: () => void
}

export function StaleNotice({ dataUpdatedAt, warning, ...props }: Props) {
  const time = formatThaiDateTime(new Date(dataUpdatedAt).toISOString())
  // ปุ่มใน OldDataNotice สูงตามหน้าอื่น หน้านี้ใช้บนแท็บเล็ตจึงต้องสูง 48px
  return (
    <div className="[&_button]:min-h-12">
      <OldDataNotice description={`ข้อมูลที่แสดงเป็นของ ${time} ${warning}`} {...props} />
    </div>
  )
}
