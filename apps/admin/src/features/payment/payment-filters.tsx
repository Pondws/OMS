import { DatePicker } from "@/components/shared/date-picker"
import { FormSelect } from "@/components/shared/form-select"
import { Button } from "@/components/ui/button"

import { hasTypeFilters, KIND_OPTIONS, METHOD_OPTIONS } from "./payment.filters"
import type { PaymentType } from "./payment.types"

type Props = {
  values: PaymentType.Filters
  onChange: (filters: Partial<PaymentType.Filters>) => void
  isFiltered: boolean
  onClear: () => void
}

export function PaymentFilters({ values, onChange, isFiltered, onClear }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {hasTypeFilters(values.view) && (
        <>
          <FormSelect
            className="w-36"
            ariaLabel="ประเภท"
            options={KIND_OPTIONS}
            value={values.kind}
            onChange={(kind) => onChange({ kind: kind ?? "" })}
          />
          <FormSelect
            className="w-36"
            ariaLabel="วิธีชำระเงิน"
            options={METHOD_OPTIONS}
            value={values.method}
            onChange={(method) => onChange({ method: method ?? "" })}
          />
        </>
      )}
      <div
        role="group"
        aria-label="ช่วงวันที่บันทึก"
        className="flex flex-wrap items-center gap-2 text-sm"
      >
        <span className="text-muted-foreground-strong">วันที่บันทึก</span>
        <DatePicker
          startDate={values.startDate}
          endDate={values.endDate}
          onDateRangeChange={onChange}
        />
      </div>
      {isFiltered && (
        <Button type="button" variant="ghost" onClick={onClear}>
          ล้างตัวกรอง
        </Button>
      )}
    </div>
  )
}
