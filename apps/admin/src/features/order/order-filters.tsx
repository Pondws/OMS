import { DatePicker } from "@/components/shared/date-picker"
import { FormSelect } from "@/components/shared/form-select"
import { SearchInput } from "@/components/shared/search-input"
import { Button } from "@/components/ui/button"

import { MAX_SEARCH_LENGTH } from "./order.const"
import {
  FULFILLMENT_OPTIONS,
  getPaymentStatusOptions,
  getStatusOptions,
  usesDateRange,
} from "./order.filters"
import type { OrderType } from "./order.types"

type Props = {
  values: OrderType.Filters
  onChange: (filters: Partial<OrderType.Filters>) => void
  isFiltered: boolean
  onClear: () => void
}

export function OrderFilters({ values, onChange, isFiltered, onClear }: Props) {
  const statusOptions = getStatusOptions(values.view)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput
        className="w-72"
        label="ค้นหาเลขออเดอร์ ชื่อ หรือเบอร์โทร"
        maxLength={MAX_SEARCH_LENGTH}
        value={values.search}
        onChange={(search) => onChange({ search })}
      />
      {statusOptions.length > 0 && (
        <FormSelect
          className="w-40"
          ariaLabel="สถานะ"
          options={statusOptions}
          value={values.status}
          onChange={(status) => onChange({ status: status ?? "" })}
        />
      )}
      <FormSelect
        className="w-40"
        ariaLabel="สถานะเงิน"
        options={getPaymentStatusOptions(values.view)}
        value={values.paymentStatus}
        onChange={(paymentStatus) => onChange({ paymentStatus: paymentStatus ?? "" })}
      />
      <FormSelect
        className="w-36"
        ariaLabel="วิธีรับ"
        options={FULFILLMENT_OPTIONS}
        value={values.fulfillment}
        onChange={(fulfillment) => onChange({ fulfillment: fulfillment ?? "" })}
      />
      {usesDateRange(values.view) && (
        <div
          role="group"
          aria-label="ช่วงวันรับ"
          className="flex flex-wrap items-center gap-2 text-sm"
        >
          <span className="text-muted-foreground-strong">วันรับ</span>
          <DatePicker
            startDate={values.startDate}
            endDate={values.endDate}
            onDateRangeChange={onChange}
          />
        </div>
      )}
      {isFiltered && (
        <Button type="button" variant="ghost" onClick={onClear}>
          ล้างตัวกรอง
        </Button>
      )}
    </div>
  )
}
