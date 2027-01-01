import { DashboardPanel, QueryContent } from "./dashboard-panel"
import { getStages } from "./dashboard.display"
import { FigureLink } from "./figure-link"
import type { DashboardQueries } from "./use-dashboard"

export function StagePanel({ orders }: Pick<DashboardQueries, "orders">) {
  return (
    <DashboardPanel title="งานตามขั้นตอน">
      <QueryContent query={orders} errorTitle="โหลดจำนวนออเดอร์ไม่สำเร็จ">
        {(counts) => (
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {getStages(counts).map(({ status, label, count, href }) => (
              <li key={status}>
                <FigureLink href={href} label={label} value={count.toLocaleString()} />
              </li>
            ))}
          </ul>
        )}
      </QueryContent>
    </DashboardPanel>
  )
}
