"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { useController, useForm } from "react-hook-form"
import { toast } from "sonner"

import { Autocomplete } from "@/components/shared/autocomplete"
import { ImageUpload } from "@/components/shared/image-upload"
import { MasterDataForm } from "@/components/shared/master-data-form"
import { Input } from "@/components/ui/input"
import { useCan } from "@/hooks/use-me"
import { handleError } from "@/lib/handle-error"
import { MAX_SLUG_LENGTH } from "@/lib/slug"
import { slugFromName } from "@/lib/slug-from-name"
import { MAX_IMAGE_MB } from "@/lib/upload-image-api"

import { productCategoryApi } from "./product-category.api"
import { PRODUCT_CATEGORY } from "./product-category.const"
import { toCategoryOption, toFormValues } from "./product-category.mapper"
import {
  productCategoryQueries,
  useSaveProductCategory,
  useUploadProductCategoryImage,
} from "./product-category.queries"
import {
  MAX_NAME_LENGTH,
  productCategoryFormSchema,
  type ProductCategoryFormValues,
} from "./product-category.schema"

const defaultValues: ProductCategoryFormValues = {
  name: "",
  slug: "",
  slugEdited: false,
  status: "ACTIVE",
  image: null,
  parent: null,
}

const loadParentOptions = async (search: string) =>
  (await productCategoryApi.getParentOptions({ search })).map(toCategoryOption)

export function ProductCategoryForm({ id }: { id?: string }) {
  const detail = useQuery({ ...productCategoryQueries.detail(id), select: toFormValues })
  const { data: childCount = 0 } = useQuery({
    ...productCategoryQueries.detail(id),
    select: (category) => category.childCount,
  })
  const save = useSaveProductCategory(id)
  const canEdit = useCan(PRODUCT_CATEGORY.feature, "edit")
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
  const { field: parentField } = useController({ control, name: "parent" })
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
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input
          {...register("name", {
            onChange: (e) => {
              if (!id) onNameChange(e.target.value, isSubmitted)
            },
          })}
          readOnly={!canEdit}
          required
          label="ชื่อหมวดหมู่สินค้า"
          maxLength={MAX_NAME_LENGTH}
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
          readOnly={!canEdit}
          required
          label="Slug"
          maxLength={MAX_SLUG_LENGTH}
          placeholder="เช่น fruit-cakes"
          helperText={
            errors.slug?.message ??
            (id
              ? "ใช้ใน URL ของหน้าหมวดหมู่"
              : "ใช้ใน URL ของหน้าหมวดหมู่ สร้างจากชื่อภาษาอังกฤษให้ ถ้าเป็นชื่อไทยให้พิมพ์เอง")
          }
          error={!!errors.slug}
        />
        <Autocomplete
          label="หมวดหลัก"
          placeholder="ไม่เลือก = เป็นหมวดหลัก"
          options={loadParentOptions}
          exclude={id ? [id] : []}
          value={parentField.value}
          onChange={(option) =>
            parentField.onChange(option && { value: option.value, label: option.label })
          }
          clearable
          disabled={!canEdit || childCount > 0}
          helperText={
            childCount > 0
              ? `หมวดนี้มีหมวดย่อย ${childCount.toLocaleString()} หมวด จึงอยู่ใต้หมวดอื่นไม่ได้`
              : "เลือกเมื่อต้องการให้เป็นหมวดย่อย เปลี่ยนแล้วจะไปอยู่ท้ายสุดของหมวดนั้น"
          }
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
          disabled={!canEdit || save.isPending}
          onSelect={([file]) => uploadImage(file)}
          onRemove={canEdit ? () => imageField.onChange(null) : undefined}
        />
      </div>
    </MasterDataForm>
  )
}
