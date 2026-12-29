"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { useController, useForm } from "react-hook-form"
import { toast } from "sonner"

import { ImageUpload } from "@/components/shared/image-upload"
import { MasterDataForm } from "@/components/shared/master-data-form"
import { Input } from "@/components/ui/input"
import { handleError } from "@/lib/handle-error"
import { MAX_IMAGE_MB } from "@/lib/upload-image-api"

import { PRODUCT_CATEGORY } from "./product-category.const"
import { toFormValues } from "./product-category.mapper"
import {
  productCategoryQueries,
  useSaveProductCategory,
  useUploadProductCategoryImage,
} from "./product-category.queries"
import {
  productCategoryFormSchema,
  type ProductCategoryFormValues,
} from "./product-category.schema"
import { slugFromName } from "./product-category.slug"

const defaultValues: ProductCategoryFormValues = {
  name: "",
  slug: "",
  slugEdited: false,
  status: "ACTIVE",
  image: null,
}

export function ProductCategoryForm({ id }: { id?: string }) {
  const detail = useQuery({ ...productCategoryQueries.detail(id), select: toFormValues })
  const save = useSaveProductCategory(id)
  const form = useForm<ProductCategoryFormValues>({
    resolver: zodResolver(productCategoryFormSchema),
    defaultValues,
  })
  const {
    control,
    register,
    formState: { errors, isSubmitted },
  } = form
  const { field: imageField } = useController({ control, name: "image" })
  const upload = useUploadProductCategoryImage()

  // slug ของรายการเดิมอาจถูกใช้เป็นลิงก์อยู่ จึงตามชื่อเฉพาะตอนสร้าง
  const { onNameChange, onSlugChange } = slugFromName(form)

  const uploadImage = (file: File) => {
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      toast.error(`รูปต้องมีขนาดไม่เกิน ${MAX_IMAGE_MB} MB`)
      return
    }
    upload.mutate(file, {
      onSuccess: (image) => imageField.onChange(image),
      onError: (error) => toast.error(handleError(error)),
    })
  }

  return (
    <MasterDataForm
      id={id}
      config={PRODUCT_CATEGORY}
      detail={detail}
      save={save}
      form={form}
      title="ข้อมูลหมวดหมู่สินค้า"
      conflictFields={["slug"]}
      isUploading={upload.isPending}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          {...register("name", {
            onChange: (e) => {
              if (!id) onNameChange(e.target.value, isSubmitted)
            },
          })}
          required
          label="ชื่อหมวดหมู่สินค้า"
          placeholder="กรุณากรอกชื่อหมวดหมู่สินค้า"
          helperText={errors.name?.message}
          error={!!errors.name}
        />
        <Input
          {...register("slug", {
            onChange: (e) => {
              if (!id) onSlugChange(e.target.value)
            },
          })}
          required
          label="Slug"
          placeholder="เช่น fruit-cakes"
          helperText={
            errors.slug?.message ??
            (id
              ? "ใช้ใน URL ของหน้าหมวดหมู่"
              : "ใช้ใน URL ของหน้าหมวดหมู่ สร้างจากชื่อภาษาอังกฤษให้ ถ้าเป็นชื่อไทยให้พิมพ์เอง")
          }
          error={!!errors.slug}
        />
        <ImageUpload
          className="md:col-span-2"
          label={
            <>
              รูปหมวดหมู่ <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span>
            </>
          }
          helperText={`JPEG, PNG หรือ WebP ไม่เกิน ${MAX_IMAGE_MB} MB`}
          value={imageField.value ? [imageField.value] : []}
          uploading={upload.isPending}
          disabled={save.isPending}
          onSelect={([file]) => uploadImage(file)}
          onRemove={() => imageField.onChange(null)}
        />
      </div>
    </MasterDataForm>
  )
}
