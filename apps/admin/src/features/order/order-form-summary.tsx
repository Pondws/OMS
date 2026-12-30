import { CardBody } from "@/components/shared/card-body"
import { formatBaht } from "@/lib/format-money"

import { getMoneyAfterEdit } from "./order-form.saved"
import { getOrderSummary } from "./order-form.summary"
import type { OrderFormValues } from "./order-form.values"
import { MoneyRow } from "./order-money"

type Props = {
  values: OrderFormValues
  /** ชื่อที่จะแสดงในออเดอร์ ยังไม่เลือกลูกค้าเป็น null */
  customerName: string | null
  /** เงินที่รับไปแล้ว ใส่เมื่อแก้ออเดอร์เดิม */
  netReceived?: string
}

function MoneyAfterEdit({ total, netReceived }: { total: string; netReceived: string }) {
  const { outstanding, amountToReturn } = getMoneyAfterEdit(total, netReceived)
  const mustReturn = amountToReturn !== "0.00"
  return (
    <>
      <MoneyRow label="รับแล้ว">{formatBaht(netReceived)}</MoneyRow>
      <MoneyRow
        label={mustReturn ? "ต้องคืนลูกค้า" : "ค้างชำระ"}
        className="text-base font-semibold text-warning"
      >
        {formatBaht(mustReturn ? amountToReturn : outstanding)}
      </MoneyRow>
    </>
  )
}

export function OrderFormSummary({ values, customerName, netReceived }: Props) {
  const summary = getOrderSummary(values)

  return (
    <CardBody title="สรุปออเดอร์">
      <div className="space-y-4">
        <div className="wrap-anywhere">
          <p className="text-muted-foreground">ลูกค้า</p>
          <p className="font-medium">{customerName ?? "ยังไม่ได้เลือก"}</p>
        </div>

        {values.items.length === 0 ? (
          <p className="text-muted-foreground">ยังไม่มีรายการ</p>
        ) : (
          <dl className="max-h-80 space-y-2 overflow-y-auto">
            {values.items.map((item, index) => (
              <MoneyRow key={item.key} label={`${item.name} × ${item.quantity || "–"}`}>
                {formatBaht(summary.lineTotals[index])}
              </MoneyRow>
            ))}
          </dl>
        )}

        <dl className="space-y-2 border-t pt-4">
          <MoneyRow label="รวมรายการ">{formatBaht(summary.itemsTotal)}</MoneyRow>
          {summary.discount !== "0.00" && (
            <MoneyRow label="ส่วนลด">−{formatBaht(summary.discount)}</MoneyRow>
          )}
          {values.fulfillment === "DELIVERY" && (
            <MoneyRow label="ค่าส่ง">{formatBaht(summary.deliveryFee)}</MoneyRow>
          )}
          <MoneyRow label="ยอดรวม" className="border-t pt-2 text-lg font-semibold">
            <span role="status">{summary.total === null ? "–" : formatBaht(summary.total)}</span>
          </MoneyRow>
          {netReceived !== undefined && summary.total !== null && (
            <MoneyAfterEdit total={summary.total} netReceived={netReceived} />
          )}
        </dl>
      </div>
    </CardBody>
  )
}
