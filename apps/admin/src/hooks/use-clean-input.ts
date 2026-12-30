"use client"

import { useCallback, useRef, type ChangeEvent, type CompositionEvent } from "react"

import { getCleanCaret, type CleanInput } from "@/lib/clean-input"

const takeSnapshot = ({ value, selectionStart, selectionEnd }: HTMLInputElement) => ({
  value,
  start: selectionStart ?? value.length,
  end: selectionEnd ?? value.length,
})

/** ตัดตัวที่ช่องนี้ไม่รับออกก่อนถึง `onChange` ใช้ได้ทั้ง `register` และ `value` */
export function useCleanInput(
  clean: CleanInput | undefined,
  onChange: ((event: ChangeEvent<HTMLInputElement>) => void) | undefined,
) {
  const beforeRef = useRef({ value: "", start: 0, end: 0 })
  const isComposingRef = useRef(false)

  // จำค่าก่อนแก้จาก DOM เพราะ react-hook-form เปลี่ยนค่าในช่องได้เองโดยไม่ render
  const containerRef = useCallback((container: HTMLElement | null) => {
    if (!container) return
    const remember = (event: Event) => {
      if (!isComposingRef.current && event.target instanceof HTMLInputElement) {
        beforeRef.current = takeSnapshot(event.target)
      }
    }
    const startComposing = (event: Event) => {
      remember(event)
      isComposingRef.current = true
    }
    container.addEventListener("beforeinput", remember)
    container.addEventListener("compositionstart", startComposing)
    return () => {
      container.removeEventListener("beforeinput", remember)
      container.removeEventListener("compositionstart", startComposing)
    }
  }, [])

  if (!clean) return { onChange }

  const apply = (input: HTMLInputElement) => {
    const cleaned = clean(input.value)
    if (cleaned === null) {
      const { value, start, end } = beforeRef.current
      input.value = value
      input.setSelectionRange(start, end)
    } else if (cleaned !== input.value) {
      const caret = getCleanCaret(input.value, input.selectionStart ?? Infinity, cleaned)
      input.value = cleaned
      input.setSelectionRange(caret, caret)
    }
    return cleaned !== null
  }

  return {
    containerRef,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      // แก้ค่าระหว่างที่แป้นพิมพ์ยังประกอบคำไม่เสร็จ จะได้ตัวอักษรซ้ำ
      if (isComposingRef.current || apply(event.target)) onChange?.(event)
    },
    onCompositionEnd: (event: CompositionEvent<HTMLInputElement>) => {
      isComposingRef.current = false
      apply(event.currentTarget)
      onChange?.(event as unknown as ChangeEvent<HTMLInputElement>)
    },
  }
}
