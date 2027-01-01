"use client"

import { useState } from "react"
import { toast } from "sonner"

import { DatePicker } from "@/components/shared/date-picker"
import { Button } from "@/components/ui/button"

import {
  getActivePresets,
  getPresetRange,
  isRangeTooLong,
  MAX_DAYS,
  RANGE_PRESETS,
} from "./report.range"
import type { ReportType } from "./report.types"

type Props = {
  range: ReportType.Range
  today: string
  onChange: (range: ReportType.Range) => void
}

export function ReportRangeFilter({ range, today, onChange }: Props) {
  const [rejectedCount, setRejectedCount] = useState(0)
  const activePresets = getActivePresets(range, today)

  const changeDates = (next: ReportType.Range) => {
    if (isRangeTooLong(next)) {
      toast.error(`เลือกได้ไม่เกิน ${MAX_DAYS} วัน`)
      // ปฏิทินจำช่วงที่เลือกไว้เอง ต้องสร้างใหม่ให้กลับมาตรงกับรายงานที่แสดงอยู่
      setRejectedCount((count) => count + 1)
      return
    }
    onChange(next)
  }

  return (
    <div role="group" aria-label="ช่วงวันของรายงาน" className="flex flex-wrap items-center gap-2">
      {RANGE_PRESETS.map(({ value, label }) => {
        const isActive = activePresets.includes(value)
        return (
          <Button
            key={value}
            type="button"
            variant="outline"
            aria-pressed={isActive}
            className={isActive ? "border-selected-border bg-selected text-link" : undefined}
            onClick={() => onChange(getPresetRange(value, today))}
          >
            {label}
          </Button>
        )
      })}
      <DatePicker
        key={rejectedCount}
        startDate={range.startDate}
        endDate={range.endDate}
        onDateRangeChange={changeDates}
      />
    </div>
  )
}
