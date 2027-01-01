"use client"

import Image from "next/image"
import { useState } from "react"
import { ImageOff } from "lucide-react"

import { markImageFailed } from "@/lib/signed-link"
import { cn } from "@/lib/utils"

import { Lightbox } from "./lightbox"

export type SignedImage = {
  /** ค่าที่ไม่ซ้ำกันและไม่เปลี่ยนเมื่อได้ลิงก์ใหม่ */
  path: string
  /** ลิงก์ชั่วคราว เป็น null เมื่อ API สร้างลิงก์ไม่ได้ */
  url: string | null
  smallUrl: string | null
}

type ThumbProps = {
  image: SignedImage
  alt: string
  className: string
  onOpen: () => void
  onError?: () => void
}

function SignedThumb({ image, alt, className, onOpen, onError }: ThumbProps) {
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
          markImageFailed(url)
          onError?.()
        }}
        className={cn("size-28 object-cover", className)}
      />
    </button>
  )
}

type Props = {
  label: string
  images: SignedImage[]
  thumbClassName?: string
  /** รูปเปิดไม่ได้ อาจเพราะลิงก์หมดอายุ */
  onError?: () => void
}

/** รูปส่วนตัวที่เปิดด้วยลิงก์ชั่วคราว กดเพื่อดูขนาดเต็ม */
export function SignedImages({ label, images, thumbClassName = "", onError }: Props) {
  const [openPath, setOpenPath] = useState<string | null>(null)

  const altOf = (index: number) => (images.length > 1 ? `${label}ที่ ${index + 1}` : label)
  const previews = images.flatMap(({ path, url }, index) =>
    url ? [{ path, url, alt: altOf(index) }] : [],
  )
  const openIndex = previews.findIndex(({ path }) => path === openPath)

  return (
    <>
      <ul aria-label={label} className="flex flex-wrap gap-2">
        {images.map((image, index) => (
          <li key={image.path}>
            <SignedThumb
              image={image}
              alt={altOf(index)}
              className={thumbClassName}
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
        onImageError={() => {
          markImageFailed(previews[openIndex].url)
          onError?.()
        }}
      />
    </>
  )
}
