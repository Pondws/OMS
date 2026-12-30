"use client"

import Image from "next/image"
import { useState } from "react"
import { ImageOff } from "lucide-react"

import { Lightbox } from "@/components/shared/lightbox"

import type { OrderType } from "./order.types"

type ThumbProps = {
  image: OrderType.Image
  alt: string
  onOpen: () => void
  onError?: () => void
}

function ReferenceThumb({ image, alt, onOpen, onError }: ThumbProps) {
  // เก็บลิงก์ที่เสีย ไม่ใช่ true/false เพื่อให้ลองใหม่เองเมื่อได้ลิงก์ใหม่
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const url = image.smallUrl ?? image.url

  if (!url || !image.url || url === failedUrl) {
    return (
      <div className="flex size-28 flex-col items-center justify-center gap-1 rounded-md border bg-muted p-2 text-center text-xs text-muted-foreground-strong">
        <ImageOff className="size-5" aria-hidden />
        {alt} เปิดไม่ได้
      </div>
    )
  }

  return (
    <button
      type="button"
      aria-label={`ดู${alt}ขนาดเต็ม`}
      onClick={onOpen}
      className="cursor-zoom-in overflow-hidden rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Image
        src={url}
        alt={alt}
        width={112}
        height={112}
        // รูปส่วนตัว ถ้าให้ Next.js ย่อรูป สำเนาจะค้างอยู่ในเซิร์ฟเวอร์หลังลิงก์หมดอายุ
        unoptimized
        onError={() => {
          setFailedUrl(url)
          onError?.()
        }}
        className="size-28 object-cover"
      />
    </button>
  )
}

type Props = {
  images: OrderType.Image[]
  /** รูปเปิดไม่ได้ อาจเพราะลิงก์หมดอายุ */
  onError?: () => void
}

export function ReferenceImages({ images, onError }: Props) {
  const [openPath, setOpenPath] = useState<string | null>(null)

  const previews = images.flatMap(({ path, url }, index) =>
    url ? [{ path, url, alt: `รูปตัวอย่างที่ ${index + 1}` }] : [],
  )
  const openIndex = previews.findIndex(({ path }) => path === openPath)

  return (
    <>
      <ul aria-label="รูปตัวอย่าง" className="flex flex-wrap gap-2">
        {images.map((image, index) => (
          <li key={image.path}>
            <ReferenceThumb
              image={image}
              alt={`รูปตัวอย่างที่ ${index + 1}`}
              onOpen={() => setOpenPath(image.path)}
              onError={onError}
            />
          </li>
        ))}
      </ul>
      <Lightbox
        images={previews}
        index={openIndex === -1 ? null : openIndex}
        onIndexChange={(index) => setOpenPath(previews[index].path)}
        onClose={() => setOpenPath(null)}
        onImageError={onError}
      />
    </>
  )
}
