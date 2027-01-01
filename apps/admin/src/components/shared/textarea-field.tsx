import { useId, type ComponentProps } from "react"

import { Textarea } from "@/components/ui/textarea"

export function TextareaField({
  error,
  hint,
  ...props
}: ComponentProps<typeof Textarea> & { error?: string; hint?: string }) {
  const hintId = useId()
  return (
    <div className="flex flex-col gap-1">
      <Textarea {...props} aria-invalid={!!error} aria-describedby={hint && hintId} />
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground-strong">
          {hint}
        </p>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
