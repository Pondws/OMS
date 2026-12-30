"use client"

import {
  SelectBase,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type SelectOption = {
  label: string
  value: string
}

type FormSelectProps = {
  className?: string
  ariaLabel?: string
  placeholder?: string
  options: SelectOption[]
  value?: string
  disabled?: boolean
  onChange?: (value: string | null) => void
}

export function FormSelect({
  className,
  ariaLabel,
  placeholder,
  options,
  value,
  disabled,
  onChange,
}: FormSelectProps) {
  return (
    <SelectBase items={options} value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className={className} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>

      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </SelectBase>
  )
}
