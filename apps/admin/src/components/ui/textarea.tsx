import * as React from "react"

import { Label } from "@/components/ui/label"
import { pasteTrimmed } from "@/lib/paste-trimmed"
import { cn } from "@/lib/utils"

type TextareaProps = React.ComponentProps<"textarea"> & {
  label?: React.ReactNode
}

function Textarea({ className, label, id, onPaste, ...props }: TextareaProps) {
  const generatedId = React.useId()
  const textareaId = id ?? generatedId

  return (
    <>
      {label != null && <Label htmlFor={textareaId}>{label}</Label>}
      <textarea
        id={textareaId}
        data-slot="textarea"
        className={cn(
          "flex field-sizing-content min-h-16 w-full rounded-sm border border-input bg-transparent px-3 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 read-only:bg-muted disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:pointer-fine:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
          className,
        )}
        {...props}
        onPaste={(event) => {
          onPaste?.(event)
          pasteTrimmed(event, props.maxLength)
        }}
      />
    </>
  )
}

export { Textarea }
