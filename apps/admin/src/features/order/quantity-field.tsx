import { Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { parseQuantity } from "./order-form.items"
import { MAX_QUANTITY } from "./order.const"

type Props = {
  /** ชื่อรายการ ใช้บอกโปรแกรมอ่านหน้าจอว่าเป็นจำนวนของอะไร */
  itemName: string
  value: string
  min?: number
  max?: number
  error?: string
  onChange: (value: string) => void
}

export function QuantityField({
  itemName,
  value,
  min = 1,
  max = MAX_QUANTITY,
  error,
  onChange,
}: Props) {
  const quantity = parseQuantity(value)

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`ลดจำนวน ${itemName}`}
          disabled={quantity <= min}
          onClick={() => onChange(String(quantity - 1))}
        >
          <Minus />
        </Button>
        <div className="w-16">
          <Input
            aria-label={`จำนวน ${itemName}`}
            numericOnly
            maxLength={String(MAX_QUANTITY).length}
            value={value}
            error={!!error}
            className="text-center tabular-nums"
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`เพิ่มจำนวน ${itemName}`}
          disabled={quantity >= max}
          onClick={() => onChange(String(quantity + 1))}
        >
          <Plus />
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
