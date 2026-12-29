import { X } from "lucide-react"

import { DatePicker } from "@/components/shared/date-picker"
import { FormSelect } from "@/components/shared/form-select"
import { Button } from "@/components/ui/button"

import { MOVEMENT_REASON_FILTER } from "./inventory.const"
import { InventoryType } from "./inventory.types"
import { DeletedBadge } from "./movement.columns"

type Filters = { skuId: string; reason: string; startDate: string; endDate: string }

type Props = {
  values: Filters
  onChange: (filters: Partial<Filters>) => void
  /** undefined = ยังไม่รู้ว่าเป็น SKU ไหน, null = ไม่มี SKU นี้ */
  sku: InventoryType.FilteredSku | null | undefined
  isError: boolean
  isFiltered: boolean
  onClear: () => void
}

function SkuFilter({ sku, isError, onClear }: Pick<Props, "sku" | "isError" | "onClear">) {
  const getText = () => {
    if (sku) return [sku.productName, sku.variantLabel].filter(Boolean).join(" · ")
    if (sku === null) return "ไม่พบ SKU นี้"
    return isError ? "โหลดชื่อ SKU ไม่สำเร็จ" : "กำลังโหลด…"
  }

  return (
    <div className="flex min-h-9 max-w-full items-center gap-2 rounded-sm border bg-muted pl-3 text-sm">
      <span className="shrink-0 text-muted-foreground-strong">เฉพาะ SKU</span>
      {sku && <span className="font-mono text-xs wrap-anywhere">{sku.code}</span>}
      <span className="min-w-0 wrap-anywhere">{getText()}</span>
      {sku?.isDeleted && <DeletedBadge />}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="เลิกกรองตาม SKU"
        onClick={onClear}
      >
        <X />
      </Button>
    </div>
  )
}

export function MovementFilters({ values, onChange, sku, isError, isFiltered, onClear }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {values.skuId && (
        <SkuFilter sku={sku} isError={isError} onClear={() => onChange({ skuId: "" })} />
      )}
      <FormSelect
        className="w-44"
        ariaLabel="ประเภท"
        options={MOVEMENT_REASON_FILTER}
        value={values.reason}
        onChange={(reason) => onChange({ reason: reason ?? "" })}
      />
      <DatePicker
        valueType="day"
        startDate={values.startDate}
        endDate={values.endDate}
        onDateRangeChange={onChange}
      />
      {isFiltered && (
        <Button type="button" variant="ghost" onClick={onClear}>
          ล้างตัวกรอง
        </Button>
      )}
    </div>
  )
}
