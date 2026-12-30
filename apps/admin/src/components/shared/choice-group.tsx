"use client"

import { useId, type ReactNode } from "react"

import { cn } from "@/lib/utils"

import { FieldMessage } from "./field-message"

type Choice<TValue extends string> = {
  value: TValue
  label: ReactNode
  hint?: ReactNode
  disabled?: boolean
}

type Props<TValue extends string> = {
  legend: string
  choices: Choice<TValue>[]
  value: string
  onChange: (value: TValue) => void
  error?: string
  disabled?: boolean
  /** การจัดเรียงของตัวเลือก */
  className?: string
}

export function ChoiceGroup<TValue extends string>({
  legend,
  choices,
  value,
  onChange,
  error,
  disabled,
  className,
}: Props<TValue>) {
  const name = useId()

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className={cn("flex flex-wrap gap-2", className)}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={cn(
              "relative flex min-w-0 cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-sm transition-colors wrap-anywhere",
              // เว้นช่องจากกรอบ เพราะโฟกัสที่ติดกับกรอบดูเหมือนถูกเลือกแล้ว
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring",
              "has-disabled:cursor-not-allowed has-disabled:opacity-60",
              value === choice.value
                ? "border-primary bg-primary/5 ring-1 ring-primary"
                : "not-has-[:disabled]:hover:bg-muted",
            )}
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={value === choice.value}
              disabled={choice.disabled}
              onChange={() => onChange(choice.value)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                value === choice.value ? "border-primary" : "border-muted-foreground",
              )}
            >
              {value === choice.value && <span className="size-2 rounded-full bg-primary" />}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-medium">{choice.label}</span>
              {choice.hint && <span className="text-muted-foreground-strong">{choice.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      <FieldMessage message={error} />
    </fieldset>
  )
}
