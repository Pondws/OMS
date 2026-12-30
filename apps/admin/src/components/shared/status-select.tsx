"use client"

import { Helper } from "@/lib/helper-function"
import { STATUS_TEXT } from "@/lib/options"
import type { Status } from "@/types/status-type"

import { FormSelect } from "./form-select"

type Props = {
  value: Status
  disabled?: boolean
  statusText?: Record<Status, string>
  onChange: (value: Status) => void
}

export function StatusSelect({ value, disabled, statusText = STATUS_TEXT, onChange }: Props) {
  return (
    <FormSelect
      className={Helper.handleColorStatus(value)}
      options={[
        { label: statusText.ACTIVE, value: "ACTIVE" },
        { label: statusText.INACTIVE, value: "INACTIVE" },
      ]}
      value={value}
      disabled={disabled}
      onChange={(next) => {
        if (next === "ACTIVE" || next === "INACTIVE") onChange(next)
      }}
    />
  )
}
