"use client"

import { useEffect, useState } from "react"
import { Search } from "lucide-react"

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { useDebounce } from "@/hooks/use-debounce"
import { cn } from "@/lib/utils"

type Props = {
  value: string
  /** เรียกหลังหยุดพิมพ์ ด้วยข้อความที่ตัดช่องว่างหัวท้ายแล้ว */
  onChange: (value: string) => void
  label: string
  maxLength?: number
  className?: string
}

export function SearchInput({ value, onChange, label, maxLength, className }: Props) {
  const [text, setText] = useState(value)
  const debouncedText = useDebounce(text)

  // ค่าเปลี่ยนจากที่อื่นได้ เช่น กดล้างตัวกรอง ส่วนค่าที่ช่องนี้เพิ่งส่งไปต้องไม่ทับตัวอักษรที่พิมพ์ต่อ
  const [seenValue, setSeenValue] = useState(value)
  if (value !== seenValue) {
    setSeenValue(value)
    if (value !== debouncedText.trim()) setText(value)
  }

  useEffect(() => {
    // ไม่เท่ากันคือยังพิมพ์อยู่ หรือเพิ่งถูกล้าง ถ้าส่งตอนนี้จะได้คำค้นเก่า
    if (debouncedText !== text) return
    if (text.trim() !== value) onChange(text.trim())
  }, [debouncedText, text, value, onChange])

  return (
    <InputGroup className={cn("max-w-full", className)}>
      <InputGroupInput
        type="search"
        aria-label={label}
        placeholder={label}
        maxLength={maxLength}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <InputGroupAddon>
        <Search aria-hidden />
      </InputGroupAddon>
    </InputGroup>
  )
}
