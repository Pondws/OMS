import { Radio } from "@base-ui/react/radio"
import { Check } from "lucide-react"

import { TAG_TEXT_COLOR } from "@/components/shared/tag-badge"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { RadioGroup } from "@/components/ui/radio-group"

import { TAG_COLORS, type TagColor } from "./product-tag.colors"

type Props = {
  value: TagColor
  disabled?: boolean
  onChange: (value: TagColor) => void
}

export function TagColorField({ value, disabled, onChange }: Props) {
  return (
    <FieldSet className="gap-2">
      <FieldLegend variant="label">สีแท็ก</FieldLegend>
      <RadioGroup
        aria-label="สีแท็ก"
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next as TagColor)}
        className="flex flex-wrap gap-2"
      >
        {TAG_COLORS.map((color) => (
          <label
            key={color.value}
            className="flex min-w-14 cursor-pointer flex-col items-center gap-1 has-data-disabled:cursor-not-allowed"
          >
            <Radio.Root
              value={color.value}
              className="flex size-11 items-center justify-center rounded-full border border-black/20 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:ring-2 data-checked:ring-primary data-checked:ring-offset-2 data-checked:focus-visible:ring-4"
              style={{ backgroundColor: color.value, color: TAG_TEXT_COLOR }}
            >
              <Radio.Indicator>
                <Check className="size-5" aria-hidden />
              </Radio.Indicator>
            </Radio.Root>
            <span className="text-sm">{color.label}</span>
          </label>
        ))}
      </RadioGroup>
    </FieldSet>
  )
}
