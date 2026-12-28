"use client"

import { useState } from "react"
import { endOfDay } from "date-fns"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"
import { DATETYPE_OPTION } from "@/lib/options"

import { FormSelect } from "./form-select"

type DateRangeChange = {
  startDate: string
  endDate: string
}

type DatePickerProps = {
  dateTypeValue: string | undefined
  onDateTypeChange: (value: string) => void
  startDate: string | undefined
  endDate: string | undefined
  onDateRangeChange: (value: DateRangeChange) => void
}

const toDateRange = (startDate?: string, endDate?: string): DateRange => ({
  from: startDate ? new Date(startDate) : undefined,
  to: endDate ? new Date(endDate) : undefined,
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
      onDateRangeChange({
        startDate: dateRange.from.toISOString(),
        // ปฏิทินให้เวลา 00:00 ต้องส่งเป็นสิ้นวันเพื่อรวมวันสุดท้ายทั้งวัน
        endDate: endOfDay(dateRange.to).toISOString(),
      })
    }
  }

  return (
    <div className="flex max-[22rem]:flex-col max-[22rem]:gap-2">
      <FormSelect
        className="w-36 shrink-0 justify-between rounded-r-none border-r-0 font-normal max-md:w-32 max-[22rem]:w-full max-[22rem]:rounded-r-sm max-[22rem]:border-r"
        options={DATETYPE_OPTION}
        value={dateTypeValue}
        onChange={(value) => {
          if (value) {
            onDateTypeChange(value)
          }
        }}
      />

      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              id="date"
              className="w-56 justify-between rounded-l-none font-normal max-md:w-auto max-md:min-w-0 max-md:flex-1 max-[22rem]:flex-none max-[22rem]:rounded-l-sm"
            />
          }
        >
          {dateRange?.from ? (
            <>
              {dateRange.from.toLocaleDateString()}
              {dateRange.to && <> - {dateRange.to.toLocaleDateString()}</>}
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
