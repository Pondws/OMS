"use client"

import { useState } from "react"
import { endOfDay } from "date-fns"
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

type DateRangeChange = {
  startDate: string
  endDate: string
}

type ValueType = "instant" | "day"

type DatePickerProps = {
  /**
   * instant = ส่งเวลาต้นวันและสิ้นวันตามเขตเวลาของเบราว์เซอร์
   * day = ส่งแค่วันที่แบบ YYYY-MM-DD แล้วให้ API ตัดวันเอง
   */
  valueType?: ValueType
  /** ไม่ใส่ `onDateTypeChange` = ไม่มีช่องเลือกชนิดวันที่ */
  dateTypeValue?: string
  onDateTypeChange?: (value: string) => void
  startDate: string | undefined
  endDate: string | undefined
  onDateRangeChange: (value: DateRangeChange) => void
}

const parseInstant = (value?: string) => (value ? new Date(value) : undefined)

const toDateRange = (valueType: ValueType, startDate?: string, endDate?: string): DateRange => {
  const parseValue = valueType === "day" ? parseDay : parseInstant
  return { from: parseValue(startDate), to: parseValue(endDate) }
}

export function DatePicker({
  valueType = "instant",
  dateTypeValue,
  onDateTypeChange,
  startDate,
  endDate,
  onDateRangeChange,
}: DatePickerProps) {
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)

  const [dateRange, setDateRange] = useState<DateRange | undefined>(() =>
    toDateRange(valueType, startDate, endDate),
  )

  // ตัวกรองใน URL ถูกล้างหรือเปลี่ยนจากที่อื่นได้ เช่น กดเมนูเดิมซ้ำ
  const [synced, setSynced] = useState({ startDate, endDate })
  if (synced.startDate !== startDate || synced.endDate !== endDate) {
    setSynced({ startDate, endDate })
    setDateRange(toDateRange(valueType, startDate, endDate))
  }

  // แบบ day ใช้รูปแบบเดียวกับวันที่ในตาราง ไม่เปลี่ยนตามภาษาของเบราว์เซอร์
  const formatLabel = (date: Date) =>
    valueType === "day" ? Helper.formatDate(date) : date.toLocaleDateString()

  const handleOpenChange = (value: boolean) => {
    setOpen(value)

    if (!value && dateRange?.from && dateRange?.to) {
      if (valueType === "day") {
        onDateRangeChange({ startDate: toDay(dateRange.from), endDate: toDay(dateRange.to) })
        return
      }
      onDateRangeChange({
        startDate: dateRange.from.toISOString(),
        // ปฏิทินให้เวลา 00:00 ต้องส่งเป็นสิ้นวันเพื่อรวมวันสุดท้ายทั้งวัน
        endDate: endOfDay(dateRange.to).toISOString(),
      })
    }
  }

  return (
    <div className="flex max-[22rem]:flex-col max-[22rem]:gap-2">
      {onDateTypeChange && (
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
      )}

      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              id="date"
              className={cn(
                "w-56 justify-between font-normal max-md:w-auto max-md:min-w-0 max-md:flex-1 max-[22rem]:flex-none",
                onDateTypeChange && "rounded-l-none max-[22rem]:rounded-l-sm",
              )}
            />
          }
        >
          {dateRange?.from ? (
            <>
              {formatLabel(dateRange.from)}
              {dateRange.to && <> - {formatLabel(dateRange.to)}</>}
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
