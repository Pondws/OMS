"use client"

import Image from "next/image"
import { useState } from "react"
import { CakeSlice } from "lucide-react"

import { cn } from "@/lib/utils"

const SIZES = {
  sm: { px: 36, className: "size-9" },
  md: { px: 40, className: "size-10" },
  lg: { px: 44, className: "size-11" },
  xl: { px: 80, className: "size-20" },
}

type ThumbnailProps = {
  url: string | null | undefined
  size?: keyof typeof SIZES
}

export function Thumbnail({ url, size = "md" }: ThumbnailProps) {
  // เก็บ URL ที่โหลดไม่ขึ้น ไม่ใช่ true/false เพื่อให้ลองโหลดใหม่เองเมื่อเปลี่ยนรูป
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const { px, className } = SIZES[size]

  if (!url || url === failedUrl) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-md bg-brand-pink-soft text-primary",
          className,
        )}
      >
        <CakeSlice className="size-5" aria-hidden />
      </div>
    )
  }

  return (
    <Image
      src={url}
      alt=""
      width={px}
      height={px}
      onError={() => setFailedUrl(url)}
      // max-width: 100% ของ Tailwind ทำให้รูปหดตามช่องที่แคบ และตารางไม่นับความกว้างรูป
      className={cn("max-w-none shrink-0 rounded-md object-cover", className)}
    />
  )
}
