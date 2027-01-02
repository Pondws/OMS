"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { Controller, useForm, useWatch } from "react-hook-form"
import type { z } from "zod"

import { MasterDataForm } from "@/components/shared/master-data-form"
import { TagBadge } from "@/components/shared/tag-badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useCan } from "@/hooks/use-me"

import { DEFAULT_TAG_COLOR } from "./product-tag.colors"
import { PRODUCT_TAG } from "./product-tag.const"
import { productTagQueries, useSaveProductTag } from "./product-tag.queries"
import { productTagFormSchema, TAG_LENGTH } from "./product-tag.schema"
import type { ProductTagType } from "./product-tag.types"
import { TagColorField } from "./tag-color-field"

type FormValues = z.infer<typeof productTagFormSchema>

const defaultValues: FormValues = {
  name: "",
  status: "ACTIVE",
  color: DEFAULT_TAG_COLOR,
  description: "",
}

const toFormValues = (tag: ProductTagType.ProductTag): FormValues => ({
  name: tag.name,
  status: tag.status,
  color: tag.color,
  description: tag.description ?? "",
  updatedAt: tag.updatedAt,
})

export function ProductTagForm({ id }: { id?: string }) {
  const detail = useQuery({ ...productTagQueries.detail(id), select: toFormValues })
  const save = useSaveProductTag(id)
  const canEdit = useCan(PRODUCT_TAG.feature, "edit")
  const form = useForm<FormValues>({ resolver: zodResolver(productTagFormSchema), defaultValues })
  const {
    control,
    register,
    formState: { errors },
  } = form
  const [name, color] = useWatch({ control, name: ["name", "color"] })

  return (
    <MasterDataForm
      id={id}
      config={PRODUCT_TAG}
      detail={detail}
      save={save}
      form={form}
      title="ข้อมูลแท็กสินค้า"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          {...register("name")}
          maxLength={TAG_LENGTH.name}
          readOnly={!canEdit}
          label="ชื่อแท็กสินค้า"
          placeholder="กรุณากรอกชื่อแท็กสินค้า"
          helperText={errors.name?.message}
          error={!!errors.name}
        />

        <div className="flex flex-col gap-1 md:col-start-1">
          <Textarea
            {...register("description")}
            maxLength={TAG_LENGTH.description}
            readOnly={!canEdit}
            label={
              <>
                คำอธิบาย <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span>
              </>
            }
            rows={3}
            placeholder="บันทึกให้พนักงาน เช่น ขายช่วง 15–26 ธ.ค."
            aria-invalid={!!errors.description}
          />
          {errors.description && (
            <p className="text-sm text-destructive">{errors.description.message}</p>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4 md:col-span-2">
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <TagColorField value={field.value} disabled={!canEdit} onChange={field.onChange} />
            )}
          />
          <div className="flex min-w-0 flex-col items-start gap-1">
            <span className="text-sm font-medium">ตัวอย่าง</span>
            <TagBadge color={color}>{name.trim() || "ชื่อแท็ก"}</TagBadge>
          </div>
        </div>
      </div>
    </MasterDataForm>
  )
}
