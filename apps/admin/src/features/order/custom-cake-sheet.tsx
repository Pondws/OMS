"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { useForm, useWatch } from "react-hook-form"

import { ImageUpload } from "@/components/shared/image-upload"
import { SideSheet, useSheetGuard } from "@/components/shared/side-sheet"
import { TextareaField } from "@/components/shared/textarea-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { handleError } from "@/lib/handle-error"
import { MAX_IMAGE_MB } from "@/lib/upload-image-api"

import { CUSTOM_CAKE_LENGTH, customCakeSchema, type CustomCakeValues } from "./order-form.schema"
import type { CustomItem } from "./order-form.values"
import { useImageLinks } from "./order-image-links"
import { orderApi } from "./order.api"
import { MAX_QUANTITY, MAX_REFERENCE_IMAGES } from "./order.const"
import { pickImages } from "./pick-images"

const EMPTY_CAKE: CustomCakeValues = {
  name: "",
  details: "",
  cakeMessage: "",
  unitPrice: "",
  quantity: "1",
  images: [],
}

const toCakeValues = (item: CustomItem): CustomCakeValues => ({
  name: item.name,
  details: item.details,
  cakeMessage: item.cakeMessage,
  unitPrice: item.unitPrice,
  quantity: item.quantity,
  images: item.images,
})

// ออฟไลน์ต้องไม่ผ่านทันที ไม่ใช่รอเงียบ ๆ เพราะปิดแผงไม่ได้ระหว่างอัปโหลด
const useUploadReferences = () =>
  useMutation({ mutationFn: orderApi.uploadReferences, networkMode: "always" })

type FormProps = {
  item?: CustomItem
  upload: ReturnType<typeof useUploadReferences>
  createPreview: (file: File) => string
  onSave: (values: CustomCakeValues) => void
}

function CustomCakeForm({ item, upload, createPreview, onSave }: FormProps) {
  const [problems, setProblems] = useState<string[]>([])
  const {
    control,
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isDirty },
  } = useForm<CustomCakeValues>({
    resolver: zodResolver(customCakeSchema),
    defaultValues: item ? toCakeValues(item) : EMPTY_CAKE,
  })
  useSheetGuard({ isDirty, isBusy: upload.isPending })
  const images = useWatch({ control, name: "images" })
  const toLink = useImageLinks()
  const uploadProblems = upload.isError ? [...problems, handleError(upload.error)] : problems

  const addImages = (picked: File[]) => {
    const { files, problems } = pickImages(picked, MAX_REFERENCE_IMAGES - images.length)
    setProblems(problems)
    upload.reset()
    if (files.length === 0) return
    upload.mutate(files, {
      onSuccess: (uploaded) => {
        const added = uploaded.map(({ path }, index) => ({
          path,
          url: createPreview(files[index]),
        }))
        setValue("images", [...getValues("images"), ...added], { shouldDirty: true })
      },
    })
  }

  const onSubmit = handleSubmit((values) => {
    if (!upload.isPending) onSave(values)
  })

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Input
        {...register("name")}
        label="ชื่อเค้ก"
        maxLength={CUSTOM_CAKE_LENGTH.name}
        required
        autoComplete="off"
        placeholder="เช่น เค้กวันเกิดลายไดโนเสาร์"
        error={!!errors.name}
        helperText={errors.name?.message}
      />
      <TextareaField
        {...register("details")}
        label="รายละเอียด (ไม่บังคับ)"
        maxLength={CUSTOM_CAKE_LENGTH.details}
        rows={4}
        placeholder="ขนาด รส สี ของตกแต่ง"
        error={errors.details?.message}
      />
      <TextareaField
        {...register("cakeMessage")}
        label="ข้อความบนเค้ก (ไม่บังคับ)"
        maxLength={CUSTOM_CAKE_LENGTH.cakeMessage}
        rows={2}
        placeholder="พิมพ์ตามที่ต้องการให้เขียน"
        error={errors.cakeMessage?.message}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          {...register("unitPrice")}
          label="ราคาต่อชิ้น (บาท)"
          required
          moneyOnly
          autoComplete="off"
          error={!!errors.unitPrice}
          helperText={errors.unitPrice?.message}
        />
        <Input
          {...register("quantity")}
          label="จำนวน"
          required
          numericOnly
          maxLength={String(MAX_QUANTITY).length}
          error={!!errors.quantity}
          helperText={errors.quantity?.message}
        />
      </div>

      <ImageUpload
        label={`รูปตัวอย่าง (${images.length}/${MAX_REFERENCE_IMAGES})`}
        value={images.map((image, index) => {
          const { url } = toLink(image)
          // ช่องอัปโหลดต้องได้ลิงก์ที่ไม่ซ้ำกันเสมอ
          return url ? { url } : { url: `data:,${image.path}`, alt: `รูปที่ ${index + 1} เปิดไม่ได้` }
        })}
        multiple
        // pickImages ตัดรูปที่เกินเอง เพื่อบอกเหตุผลและไม่ให้รูปที่ใหญ่เกินแย่งที่ ค่านี้จึงใช้แค่ซ่อนช่องเมื่อเต็ม
        maxFiles={images.length >= MAX_REFERENCE_IMAGES ? 0 : undefined}
        uploading={upload.isPending}
        hint={`ไม่เกิน ${MAX_IMAGE_MB} MB`}
        error={uploadProblems.length > 0}
        helperText={uploadProblems.join(" ") || undefined}
        onSelect={addImages}
        onRemove={(index) =>
          setValue(
            "images",
            images.filter((_, i) => i !== index),
            { shouldDirty: true },
          )
        }
        tileClassName="size-28"
      />

      <Button type="submit" disabled={upload.isPending}>
        {upload.isPending ? "กำลังอัปโหลดรูป..." : item ? "บันทึกการแก้ไข" : "เพิ่มในออเดอร์"}
      </Button>
    </form>
  )
}

type Props = {
  open: boolean
  /** มี = แก้ไข ไม่มี = เพิ่ม */
  item?: CustomItem
  /** ลิงก์ที่ได้ต้องใช้ได้จนออกจากฟอร์มออเดอร์ ไม่ใช่แค่จนปิดแผง */
  createPreview: (file: File) => string
  onClose: () => void
  onSave: (values: CustomCakeValues) => void
}

export function CustomCakeSheet({ open, item, createPreview, onClose, onSave }: Props) {
  const upload = useUploadReferences()

  const close = () => {
    upload.reset()
    onClose()
  }

  return (
    <SideSheet open={open} onClose={close} size="lg" title={item ? "แก้ไขเค้กสั่งทำ" : "เพิ่มเค้กสั่งทำ"}>
      <CustomCakeForm
        item={item}
        upload={upload}
        createPreview={createPreview}
        onSave={(values) => {
          close()
          onSave(values)
        }}
      />
    </SideSheet>
  )
}
