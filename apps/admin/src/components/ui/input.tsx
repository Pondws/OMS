import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface InputProps extends React.ComponentProps<"input"> {
  label?: string
  description?: string
  helperText?: string
  error?: boolean
  numericOnly?: boolean
}

function Input({
  className,
  type,
  label,
  helperText,
  error,
  numericOnly,
  onChange,
  id,
  ...props
}: InputProps) {
  const generatedId = React.useId()
  const inputId = id ?? generatedId

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (numericOnly) {
      const cleaned = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "")
      if (cleaned !== e.target.value) e.target.value = cleaned
    }
    onChange?.(e)
  }

  return (
    <div className="flex flex-col gap-1">
      {label && <Label htmlFor={inputId}>{label}</Label>}

      <InputPrimitive
        id={inputId}
        type={numericOnly ? "text" : type}
        inputMode={numericOnly ? "numeric" : props.inputMode}
        pattern={numericOnly ? "[0-9]*" : props.pattern}
        aria-invalid={error || undefined}
        data-slot="input"
        className={cn(
          "h-9 pointer-coarse:h-11 w-full min-w-0 rounded-sm border border-input bg-transparent px-3 py-1 text-base transition-colors placeholder:text-muted-foreground outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 read-only:bg-muted disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:pointer-fine:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
          error && [
            "border-destructive",
            "ring-3 ring-destructive/20",
            "focus-visible:border-destructive",
            "focus-visible:ring-destructive/30",
          ],
          className,
        )}
        {...props}
        onChange={handleChange}
      />

      {helperText && (
        <p className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}>
          {helperText}
        </p>
      )}
    </div>
  )
}

export { Input }
