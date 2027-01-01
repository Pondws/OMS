"use client"

import { useState } from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"
import { parseDay, toDay } from "@/lib/day"
import { Helper } from "@/lib/helper-function"
import { DATETYPE_OPTION } from "@/lib/options"
import { cn } from "@/lib/utils"

import { FormSelect } from "./form-select"

/** YYYY-MM-DD แล้วให้ API ตัดวันตามเวลาไทย */
type DateRangeChange = {
  startDate: string
  endDate: string
}

type DatePickerProps = {
  /** ไม่ใส่ `onDateTypeChange` = ไม่มีช่องเลือกชนิดวันที่ */
  dateTypeValue?: string
  onDateTypeChange?: (value: string) => void
  startDate: string | undefined
  endDate: string | undefined
  onDateRangeChange: (value: DateRangeChange) => void
}

const toDateRange = (startDate?: string, endDate?: string): DateRange => ({
  from: parseDay(startDate),
  to: parseDay(endDate),
})

export function DatePicker({
  dateTypeValue,
  onDateTypeChange,
  startDate,
  endDate,
  onDateRangeChange,
}: DatePickerProps) {
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)

  const [dateRange, setDateRange] = useState<DateRange | undefined>(() =>
    toDateRange(startDate, endDate),
  )

  // ตัวกรองใน URL ถูกล้างหรือเปลี่ยนจากที่อื่นได้ เช่น กดเมนูเดิมซ้ำ
  const [synced, setSynced] = useState({ startDate, endDate })
  if (synced.startDate !== startDate || synced.endDate !== endDate) {
    setSynced({ startDate, endDate })
    setDateRange(toDateRange(startDate, endDate))
  }

  const handleOpenChange = (value: boolean) => {
    setOpen(value)

    if (!value && dateRange?.from && dateRange?.to) {
      onDateRangeChange({ startDate: toDay(dateRange.from), endDate: toDay(dateRange.to) })
    }
  }

  return (
    <div className="flex @max-[20rem]:flex-col @max-[20rem]:gap-2">
      {onDateTypeChange && (
        <FormSelect
          className="w-36 shrink-0 justify-between rounded-r-none border-r-0 font-normal max-md:w-32 @max-[20rem]:w-full @max-[20rem]:rounded-r-sm @max-[20rem]:border-r"
          options={DATETYPE_OPTION}
          value={dateTypeValue}
          onChange={(value) => {
            if (value) {
              onDateTypeChange(value)
            }
          }}
        />
      )}

      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              id="date"
              className={cn(
                "w-56 min-w-0 shrink justify-between font-normal max-md:w-auto max-md:flex-1 @max-[20rem]:flex-none",
                onDateTypeChange && "rounded-l-none @max-[20rem]:rounded-l-sm",
              )}
            />
          }
        >
          {dateRange?.from ? (
            <>
              {Helper.formatDate(dateRange.from)}
              {dateRange.to && <> - {Helper.formatDate(dateRange.to)}</>}
            </>
          ) : (
            "เลือกวันที่"
          )}
        </PopoverTrigger>

        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
          <Calendar
            mode="range"
            defaultMonth={dateRange?.from}
            numberOfMonths={isMobile ? 1 : 2}
            selected={dateRange}
            onSelect={setDateRange}
            className="rounded-lg border shadow-sm"
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
