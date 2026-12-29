import { useState } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import type { UseFormReturn } from "react-hook-form"
import { toast } from "sonner"

import { handleError } from "@/lib/handle-error"
import { MAX_IMAGE_MB, uploadImageApi } from "@/lib/upload-image-api"

import { sameIds } from "./product-sku"
import { MAX_IMAGES } from "./product.const"
import type { ProductFormValues } from "./product.schema"

type Form = Pick<UseFormReturn<ProductFormValues>, "getValues" | "setValue">
type ImagePath = "images" | `imageGroups.${number}.images`

const dirty = { shouldDirty: true, shouldValidate: true }

/** อัปโหลด ลบ และเรียงรูปหลักกับรูปตามตัวเลือก */
export function useProductImages({ getValues, setValue }: Form) {
  /** หาที่เก็บรูปของกลุ่มจากชุดค่า เช่น [ดำ] → "imageGroups.0.images" ถ้าไม่เจอกลุ่มนั้นคืน null */
  const groupPath = (optionIds: string[]): ImagePath | null => {
    const i = getValues("imageGroups").findIndex((g) => sameIds(g.optionIds, optionIds))
    return i < 0 ? null : `imageGroups.${i}.images`
  }

  // นับเป็นจำนวน เพราะอัปโหลดหลายกลุ่มพร้อมกันได้
  const [uploadingCount, setUploadingCount] = useState(0)
  const isUploading = uploadingCount > 0

  const upload = async (getPath: () => ImagePath | null, picked: File[]) => {
    const before = getPath()
    if (!before) return

    const isTooLarge = (file: File) => file.size > MAX_IMAGE_MB * 1024 * 1024
    const tooLarge = picked.filter(isTooLarge)
    if (tooLarge.length > 0) {
      const names = tooLarge.map((file) => file.name).join(", ")
      toast.error(`รูปต้องมีขนาดไม่เกิน ${MAX_IMAGE_MB} MB: ${names}`)
    }
    const files = picked.filter((file) => !isTooLarge(file))
    if (files.length === 0) return

    const remaining = MAX_IMAGES - getValues(before).length
    if (remaining <= 0) return toast.error(`อัปโหลดได้ไม่เกิน ${MAX_IMAGES} รูป`)
    if (files.length > remaining) toast.warning(`เพิ่มได้อีก ${remaining} รูป รูปที่เกินจะไม่ถูกอัปโหลด`)

    setUploadingCount((n) => n + 1)
    try {
      const uploaded = await uploadImageApi("products", files.slice(0, remaining))

      // หาที่เก็บใหม่อีกรอบ เพราะระหว่างรออัปโหลด ผู้ใช้อาจแก้ตัวเลือกจนลำดับกลุ่มเปลี่ยน
      const path = getPath()
      if (!path) return toast.error("ตัวเลือกถูกเปลี่ยนระหว่างอัปโหลด กรุณาอัปโหลดใหม่")

      setValue(path, [...getValues(path), ...uploaded].slice(0, MAX_IMAGES), dirty)
    } catch (error) {
      toast.error(handleError(error))
    } finally {
      setUploadingCount((n) => n - 1)
    }
  }

  const removeImage = (path: ImagePath, index: number) => {
    setValue(
      path,
      getValues(path).filter((_, i) => i !== index),
      dirty,
    )
  }

  const reorderImages = (path: ImagePath, from: number, to: number) => {
    setValue(path, arrayMove(getValues(path), from, to), dirty)
  }

  return {
    isUploading,
    uploadImages: (files: File[]) => upload(() => "images", files),
    uploadGroupImages: (optionIds: string[], files: File[]) =>
      upload(() => groupPath(optionIds), files),
    removeImage,
    reorderImages,
  }
}
