import Link from "next/link"
import {
  Banknote,
  ChevronRight,
  CircleCheck,
  Clock,
  PackageMinus,
  ReceiptText,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { DashboardPanel, PanelSkeleton } from "./dashboard-panel"
import { getAttentionItems, type AttentionItem } from "./dashboard.display"
import type { DashboardQueries } from "./use-dashboard"

const ICONS: Record<AttentionItem["id"], LucideIcon> = {
  overdue: TriangleAlert,
  pending: Clock,
  slips: ReceiptText,
  toReturn: Banknote,
  stock: PackageMinus,
}

type Props = Pick<DashboardQueries, "orders" | "slips" | "stock">

export function AttentionPanel({ orders, slips, stock }: Props) {
  const items = getAttentionItems({
    orders: orders.data,
    payments: slips?.data,
    stock: stock?.data,
  })
  const missing = [
    { name: "เรื่องของออเดอร์", query: orders },
    { name: "สลิปรอตรวจ", query: slips },
    { name: "สต็อกที่ใกล้หมด", query: stock },
  ].flatMap(({ name, query }) => (query && query.data === undefined ? [{ name, query }] : []))
  const failed = missing.filter(({ query }) => !query.isFetching)

  return (
    <DashboardPanel title="ต้องจัดการ">
      {items.length > 0 && (
        <ul className="divide-y">
          {items.map((item) => (
            <AttentionRow key={item.id} item={item} />
          ))}
        </ul>
      )}
      {missing.length > failed.length && <PanelSkeleton />}
      {failed.map(({ name, query }) => (
        <div
          key={name}
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-destructive-soft p-3 text-sm"
        >
          <p className="font-medium text-destructive">โหลด{name}ไม่สำเร็จ</p>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            ลองอีกครั้ง
          </Button>
        </div>
      ))}
      {items.length === 0 && missing.length === 0 && (
        <p className="flex items-center gap-2 text-sm">
          <CircleCheck className="size-5 shrink-0 text-success" aria-hidden />
          ไม่มีเรื่องที่ต้องจัดการ
        </p>
      )}
    </DashboardPanel>
  )
}

function AttentionRow({ item: { id, label, count, unit, detail, href } }: { item: AttentionItem }) {
  const Icon = ICONS[id]
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 rounded-md px-2 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Icon
          className={cn("size-5 shrink-0", id === "overdue" ? "text-destructive" : "text-warning")}
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          <span className="font-medium">{label}</span>
          {detail && <span className="block text-sm text-muted-foreground-strong">{detail}</span>}
        </span>
        <span className="whitespace-nowrap">
          <span className="text-lg font-semibold tabular-nums">{count.toLocaleString()}</span>{" "}
          {unit}
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  )
}
