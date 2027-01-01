"use client"

import { useState } from "react"
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { parseDay, toDay } from "@/lib/day"

import { getDayText, shiftDay } from "./schedule.display"

type Props = {
  day: string
  today: string
  onChange: (day: string) => void
}

export function DaySwitch({ day, today, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div role="group" aria-label="เลือกวัน" className="flex flex-wrap items-center gap-2">
      {/* อยู่ซ้ายสุด ลูกศรจึงไม่ขยับตอนปุ่มนี้ขึ้นมา กดเลื่อนวันติดกันได้ */}
      {day !== today && (
        <Button variant="ghost" onClick={() => onChange(today)}>
          กลับมาวันนี้
        </Button>
      )}
      <Button
        variant="outline"
        size="icon"
        aria-label="วันก่อนหน้า"
        onClick={() => onChange(shiftDay(day, -1))}
      >
        <ChevronLeft />
      </Button>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger render={<Button variant="outline" className="min-w-48 tabular-nums" />}>
          <CalendarDays />
          {getDayText(day, today)}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            required
            today={parseDay(today)}
            defaultMonth={parseDay(day)}
            selected={parseDay(day)}
            onSelect={(date) => {
              onChange(toDay(date))
              setIsOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
      <Button
        variant="outline"
        size="icon"
        aria-label="วันถัดไป"
        onClick={() => onChange(shiftDay(day, 1))}
      >
        <ChevronRight />
      </Button>
    </div>
  )
}
