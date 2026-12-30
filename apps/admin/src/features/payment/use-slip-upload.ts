"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"

import { useObjectUrls } from "@/hooks/use-object-urls"
import { handleError } from "@/lib/handle-error"
import { MAX_IMAGE_MB } from "@/lib/upload-image-api"

import { paymentApi } from "./payment.api"
import type { SlipFile } from "./payment.rules"

/** เรียกจาก component ที่อยู่จนบันทึกเสร็จ ไม่งั้นลิงก์รูปและผลอัปโหลดจะหายไปก่อน */
export function useSlipUpload(onUploaded: (slip: SlipFile) => void) {
  const createPreview = useObjectUrls()
  const [isTooLarge, setIsTooLarge] = useState(false)
  const { mutate, isPending, error } = useMutation({
    mutationFn: paymentApi.uploadSlip,
    // ออฟไลน์ต้องไม่ผ่านทันที ไม่ใช่รอเงียบ ๆ เพราะบันทึกไม่ได้ระหว่างอัปโหลด
    networkMode: "always",
    onSuccess: (path, file) => onUploaded({ path, url: createPreview(file) }),
  })
  const failure = error ? handleError(error) : undefined

  return {
    upload: (file: File) => {
      const isRefused = file.size > MAX_IMAGE_MB * 1024 * 1024
      setIsTooLarge(isRefused)
      if (!isRefused) mutate(file)
    },
    isPending,
    error: isTooLarge ? `รูปต้องมีขนาดไม่เกิน ${MAX_IMAGE_MB} MB` : failure,
  }
}

export type SlipUpload = ReturnType<typeof useSlipUpload>
