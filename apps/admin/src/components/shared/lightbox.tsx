"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

import { closeOnEscapeFirst } from "@/lib/escape-guard"
import { cn } from "@/lib/utils"

export const iconButton = cn(
  "absolute z-10 cursor-pointer rounded-full bg-background/80 p-1 pointer-coarse:p-[15px] shadow-sm",
  "hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  "disabled:pointer-events-none disabled:opacity-50",
)

/** Full-screen preview on a native <dialog> (Esc closes, focus is trapped). */
export function Lightbox({
  images,
  index,
  onIndexChange,
  onClose,
  onImageError,
}: {
  images: { url: string; alt?: string | null }[]
  index: number | null
  onIndexChange: (index: number) => void
  onClose: () => void
  onImageError?: () => void
}) {
  const dialogRef = React.useRef<HTMLDialogElement>(null)
  const current = index !== null ? images[index] : undefined

  React.useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (current && !dialog.open) dialog.showModal()
    if (!current && dialog.open) dialog.close()
  }, [current])

  const isOpen = !!current
  React.useEffect(() => {
    if (isOpen) return closeOnEscapeFirst(window, () => dialogRef.current?.close())
  }, [isOpen])

  const go = (step: number) => {
    if (index === null || images.length < 2) return
    onIndexChange((index + step + images.length) % images.length)
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      // Clicking the backdrop (the dialog itself, not its content) closes it
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1)
        if (e.key === "ArrowLeft") go(-1)
      }}
      className="m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 backdrop:bg-black/80"
    >
      {current && index !== null && (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.url}
            onError={onImageError}
            alt={current.alt ?? `รูปที่ ${index + 1}`}
            className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain"
          />

          <button
            type="button"
            aria-label="ปิดรูปตัวอย่าง"
            onClick={onClose}
            className={cn(iconButton, "right-2 top-2 p-1.5 pointer-coarse:p-3.5")}
          >
            <X className="size-4" aria-hidden />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="รูปก่อนหน้า"
                onClick={() => go(-1)}
                className={cn(
                  iconButton,
                  "left-2 top-1/2 -translate-y-1/2 p-1.5 pointer-coarse:p-3.5",
                )}
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="รูปถัดไป"
                onClick={() => go(1)}
                className={cn(
                  iconButton,
                  "right-2 top-1/2 -translate-y-1/2 p-1.5 pointer-coarse:p-3.5",
                )}
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
              <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-background/80 px-2 py-0.5 text-xs">
                {index + 1} / {images.length}
              </span>
            </>
          )}
        </div>
      )}
    </dialog>
  )
}
