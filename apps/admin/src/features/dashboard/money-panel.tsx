import { formatBaht } from "@/lib/format-money"

import { DashboardPanel, QueryContent } from "./dashboard-panel"
import { getPaymentsPath, OUTSTANDING_PATH } from "./dashboard.display"
import { FigureLink } from "./figure-link"
import type { DashboardQueries } from "./use-dashboard"

type Props = {
  today: string
  orders: DashboardQueries["orders"]
  payments: NonNullable<DashboardQueries["payments"]>
}

export function MoneyPanel({ today, orders, payments }: Props) {
  return (
    <DashboardPanel title="เงิน">
      <div className="space-y-3">
        <QueryContent query={payments} errorTitle="โหลดเงินที่รับวันนี้ไม่สำเร็จ">
          {({ totals }) => (
            <FigureLink
              href={getPaymentsPath(today)}
              label="เงินที่รับวันนี้"
              value={formatBaht(totals.received)}
              detail={`คืนเงินวันนี้ ${formatBaht(totals.refunded)}`}
            />
          )}
        </QueryContent>
        <QueryContent query={orders} errorTitle="โหลดยอดค้างชำระไม่สำเร็จ">
          {({ outstanding, outstandingAmount }) => (
            <FigureLink
              href={OUTSTANDING_PATH}
              label="ค้างชำระ"
              value={formatBaht(outstandingAmount)}
              detail={`จาก ${outstanding.toLocaleString()} ออเดอร์`}
            />
          )}
        </QueryContent>
      </div>
    </DashboardPanel>
  )
}
