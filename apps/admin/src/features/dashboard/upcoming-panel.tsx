import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { FulfillmentLabel, OrderStatusBadge } from "@/features/order"
import { getContact, type ScheduleType } from "@/features/schedule"
import { toThaiTime } from "@/lib/day"
import { MODULE_PAGES } from "@/lib/module-pages"
import { formatOrderNumber, getOrderPath } from "@/lib/order-ref"

import { DashboardPanel, QueryContent } from "./dashboard-panel"
import { getNextStops } from "./dashboard.display"
import type { DashboardQueries } from "./use-dashboard"

type Props = Pick<DashboardQueries, "schedule"> & { now: number }

export function UpcomingPanel({ schedule, now }: Props) {
  return (
    <DashboardPanel
      title="นัดถัดไปของวันนี้"
      action={
        <Link
          href={MODULE_PAGES.schedule.path}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          เปิดตารางนัด
        </Link>
      }
    >
      <QueryContent query={schedule} errorTitle="โหลดนัดวันนี้ไม่สำเร็จ">
        {({ data: { orders } }) => {
          const stops = getNextStops(orders, now)
          if (stops.length === 0) {
            return <p className="text-sm">{orders.length > 0 ? "ไม่มีนัดที่เหลือของวันนี้" : "วันนี้ไม่มีนัด"}</p>
          }
          return (
            <ul className="divide-y">
              {stops.map((stop) => (
                <StopRow key={stop.id} stop={stop} />
              ))}
            </ul>
          )
        }}
      </QueryContent>
    </DashboardPanel>
  )
}

function StopRow({ stop }: { stop: ScheduleType.Stop }) {
  return (
    <li>
      <Link
        href={getOrderPath(stop.id)}
        className="flex items-center gap-3 rounded-md px-2 py-3 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="text-lg font-semibold tabular-nums">
          {toThaiTime(Date.parse(stop.dueAt))}
        </span>
        <span className="min-w-0 flex-1 wrap-anywhere">
          <span className="font-medium">
            <span className="tabular-nums">{formatOrderNumber(stop.number)}</span>{" "}
            {getContact(stop).name ?? "ไม่ระบุชื่อ"}
          </span>
          <span className="block">
            <FulfillmentLabel fulfillment={stop.fulfillment} />
          </span>
        </span>
        <OrderStatusBadge status={stop.status} />
      </Link>
    </li>
  )
}
