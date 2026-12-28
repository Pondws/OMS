"use client"

import { Helper } from "@/lib/helper-function"
import { STATUS } from "@/lib/options"
import type { Status } from "@/types/status-type"

import { FormSelect } from "./form-select"

type Props = {
  value: Status
  onChange: (value: Status) => void
}

export function StatusSelect({ value, onChange }: Props) {
  return (
    <FormSelect
      className={Helper.handleColorStatus(value)}
      options={STATUS}
      value={value}
      onChange={(next) => {
        if (next === "ACTIVE" || next === "INACTIVE") onChange(next)
      }}
    />
  )
}
