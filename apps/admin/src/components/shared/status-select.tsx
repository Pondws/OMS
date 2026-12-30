"use client"

import { Helper } from "@/lib/helper-function"
import { STATUS } from "@/lib/options"
import type { Status } from "@/types/status-type"

import { FormSelect } from "./form-select"

type Props = {
  value: Status
  disabled?: boolean
  onChange: (value: Status) => void
}

export function StatusSelect({ value, disabled, onChange }: Props) {
  return (
    <FormSelect
      className={Helper.handleColorStatus(value)}
      options={STATUS}
      value={value}
      disabled={disabled}
      onChange={(next) => {
        if (next === "ACTIVE" || next === "INACTIVE") onChange(next)
      }}
    />
  )
}
