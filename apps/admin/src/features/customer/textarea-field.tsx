import type { ComponentProps } from "react"

import { Textarea } from "@/components/ui/textarea"

export function TextareaField({
  error,
  ...props
}: ComponentProps<typeof Textarea> & { error?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <Textarea {...props} aria-invalid={!!error} />
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
