import { TabsList, TabsTrigger } from "@/components/ui/tabs"

type Props = {
  /** `count` ไม่มี = ไม่แสดงจำนวน เช่น ยังโหลดไม่ได้ */
  views: readonly { value: string; label: string; count?: number }[]
}

/** ต้องอยู่ใน `Tabs` ซึ่งเป็นตัวเก็บมุมมองที่เลือก */
export function ViewTabs({ views }: Props) {
  return (
    <TabsList aria-label="มุมมอง">
      {views.map(({ value, label, count }) => (
        <TabsTrigger key={value} value={value}>
          {label}
          {count !== undefined && <span className="tabular-nums">{count.toLocaleString()}</span>}
        </TabsTrigger>
      ))}
    </TabsList>
  )
}
