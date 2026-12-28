"use client"

import { useRouter } from "next/navigation"
import { useEffect, useId, useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, Save, X } from "lucide-react"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { Header } from "@/components/layout/header"
import { Autocomplete } from "@/components/shared/autocomplete"
import { CardBody } from "@/components/shared/card-body"
import { FormTable } from "@/components/shared/form-table"
import { ImageUpload } from "@/components/shared/image-upload"
import { StatusSelect } from "@/components/shared/status-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { productCategoryApi } from "@/features/product-category"
import { productTagApi } from "@/features/product-tag"
import { variantAttributeApi } from "@/features/variant-attribute"
import { handleError } from "@/lib/handle-error"
import { cn } from "@/lib/utils"

import { skuColumns } from "./product.columns"
import { DEFAULT_VALUES, MAX_IMAGES, PRODUCT } from "./product.const"
import { slugify, toPayload } from "./product.mapper"
import { productQueries, useSaveProduct } from "./product.queries"
import { productSchema, type ProductFormValues } from "./product.schema"
import { useProductAttributes } from "./use-product-attributes"
import { useProductImages } from "./use-product-images"

export function ProductForm({ id }: { id?: string }) {
  const isEdit = !!id
  const formId = useId()
  const descId = useId()
  const router = useRouter()

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    getFieldState,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const name = useWatch({ control, name: "name" })
  const images = useWatch({ control, name: "images" })
  const attributes = useWatch({ control, name: "attributes" })
  const imageGroups = useWatch({ control, name: "imageGroups" })
  const skus = useWatch({ control, name: "skus" })
  // fields ไม่เปลี่ยนตอนพิมพ์ในตาราง ฟอร์มจึงไม่ re-render ทั้งหน้า
  const { fields: skuFields } = useFieldArray({ control, name: "skus" })

  // id → { name, colorHex } ใช้แสดงป้ายของแต่ละกลุ่มรูป
  const optionById = useMemo(
    () => new Map(attributes.flatMap((o) => o.options.map((v) => [v.id, v] as const))),
    [attributes],
  )
  const skusError = errors.skus?.root?.message ?? errors.skus?.message

  const { data } = useQuery(productQueries.detail(id))

  useEffect(() => {
    if (data) reset(data)
  }, [data, reset])

  const backToList = () => router.push(PRODUCT.path.list)

  const { mutate, isPending } = useSaveProduct(id)

  const columns = useMemo(
    () => skuColumns({ control, register, errors, attributes, disabled: isPending }),
    [control, register, errors, attributes, isPending],
  )

  const onSubmit = (values: ProductFormValues) =>
    mutate(toPayload(values), {
      onSuccess: () => {
        toast.success("บันทึกข้อมูลสำเร็จ")
        backToList()
      },
      onError: (error) => toast.error(handleError(error)),
    })

  // สร้าง slug จากชื่อ จนกว่าผู้ใช้จะแก้ slug เอง (เฉพาะตอนสร้าง)
  useEffect(() => {
    if (isEdit || getFieldState("slug").isDirty) return
    setValue("slug", slugify(name))
  }, [name, isEdit, getFieldState, setValue])

  const { isUploading, uploadImages, uploadGroupImages, removeImage, reorderImages } =
    useProductImages({ getValues, setValue })
  const { changeAttributes, removeAttribute, toggleValue, toggleAllValues, toggleImageAttribute } =
    useProductAttributes({ getValues, setValue })

  return (
    <div className="p-4">
      <Header
        routes={[
          { name: PRODUCT.name, path: PRODUCT.path.list },
          { name: PRODUCT.text(isEdit ? "update" : "create"), path: "" },
        ]}
        title={PRODUCT.text(isEdit ? "update" : "create")}
        actionButton={
          <>
            <Button type="button" onClick={backToList} size="lg" className="px-8" variant="outline">
              <ArrowLeft />
              กลับ
            </Button>
            <Button
              type="submit"
              form={formId}
              size="lg"
              className="px-8"
              disabled={isPending || isUploading || (isEdit && !isDirty)}
            >
              <Save />
              {isUploading ? "กำลังอัปโหลดรูป..." : isPending ? "กำลังบันทึก..." : "บันทึก"}
            </Button>
          </>
        }
      />

      <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <CardBody
          title="ข้อมูลสินค้า"
          action={
            <Controller
              control={control}
              name="status"
              render={({ field }) => <StatusSelect value={field.value} onChange={field.onChange} />}
            />
          }
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              {...register("name")}
              required
              label="ชื่อสินค้า"
              placeholder="กรุณากรอกชื่อสินค้า"
              helperText={errors.name?.message}
              error={!!errors.name}
            />

            <Input
              {...register("slug")}
              required
              label="Slug"
              placeholder="เช่น basic-cotton-tee"
              helperText={errors.slug?.message ?? "ใช้ใน URL ของหน้าสินค้า สร้างจากชื่อให้อัตโนมัติ"}
              error={!!errors.slug}
            />

            <div className="flex flex-col gap-2 md:col-span-2">
              <label htmlFor={descId} className="text-sm font-medium">
                รายละเอียดสินค้า <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span>
              </label>
              <Textarea
                id={descId}
                rows={5}
                placeholder="กรอกรายละเอียดสินค้า"
                {...register("description")}
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              )}
            </div>
          </div>
        </CardBody>

        <CardBody title="จัดหมวดหมู่">
          <div className="grid gap-4 md:grid-cols-2">
            <Controller
              control={control}
              name="category"
              render={({ field, fieldState }) => (
                <Autocomplete
                  label="หมวดหมู่สินค้า"
                  placeholder="เลือกหมวดหมู่สินค้า"
                  options={(search) => productCategoryApi.getOptions({ search })}
                  value={field.value}
                  onChange={field.onChange}
                  clearable
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="tags"
              render={({ field, fieldState }) => (
                <Autocomplete
                  multiple
                  label="แท็กสินค้า"
                  placeholder="เลือกแท็กสินค้า"
                  options={(search) => productTagApi.getOptions({ search })}
                  value={field.value}
                  onChange={field.onChange}
                  clearable
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
          </div>
        </CardBody>

        <CardBody title={`รูปภาพ (${images.length}/${MAX_IMAGES})`}>
          <ImageUpload
            placeholder="อัปโหลดรูป"
            value={images}
            error={!!errors.images}
            helperText={errors.images?.message}
            multiple
            disabled={isPending || images.length >= MAX_IMAGES}
            onSelect={(files) => uploadImages(files)}
            onRemove={(i) => removeImage("images", i)}
            onReorder={(from, to) => reorderImages("images", from, to)}
            primaryBadge="รูปหลัก"
          />
        </CardBody>

        <CardBody title="ตัวเลือกสินค้า">
          <div className="space-y-4">
            <Autocomplete
              label="ตัวเลือกสินค้า"
              placeholder="เลือกตัวเลือกสินค้า เช่น สี ไซส์ (ไม่บังคับ)"
              options={(search) => variantAttributeApi.getOptions({ search })}
              value={attributes.map(({ attributeId, name }) => ({
                value: attributeId,
                label: name,
              }))}
              onChange={changeAttributes}
              multiple
              clearable
              disabled={isPending}
              error={!!errors.attributes?.message}
              helperText={errors.attributes?.message}
            />

            {attributes.length > 0 && (
              <div className="space-y-3">
                {attributes.map((attribute, index) => {
                  const selected = new Set(attribute.selectedOptionIds)
                  const allSelected = selected.size === attribute.options.length
                  const error = errors.attributes?.[index]?.selectedOptionIds?.message

                  return (
                    <div key={attribute.attributeId} className="space-y-3 rounded-lg border p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-medium">{attribute.name}</h4>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          เลือก {selected.size}/{attribute.options.length}
                        </span>

                        <label className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                          <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={attribute.showImage}
                            disabled={isPending}
                            onChange={() => toggleImageAttribute(index)}
                          />
                          ใช้รูปตามตัวเลือกนี้
                        </label>

                        <div className="ml-auto flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isPending}
                            onClick={() => toggleAllValues(index, !allSelected)}
                          >
                            {allSelected ? "ล้างที่เลือก" : "เลือกทั้งหมด"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-destructive"
                            disabled={isPending}
                            onClick={() => removeAttribute(index)}
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {attribute.options.map((v) => {
                          const checked = selected.has(v.id)
                          return (
                            <button
                              key={v.id}
                              type="button"
                              aria-pressed={checked}
                              disabled={isPending}
                              onClick={() => toggleValue(index, v.id)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                                checked
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "text-muted-foreground hover:bg-muted",
                              )}
                            >
                              {v.colorHex && (
                                <span
                                  className="size-3 rounded-full border"
                                  style={{ backgroundColor: v.colorHex }}
                                />
                              )}
                              {v.name}
                            </button>
                          )
                        })}
                      </div>

                      {error ? (
                        <p className="text-sm text-destructive">{error}</p>
                      ) : (
                        selected.size === 0 && (
                          <p className="text-sm text-muted-foreground">เลือกอย่างน้อย 1 ค่า</p>
                        )
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </CardBody>

        {imageGroups.length > 0 && (
          <CardBody title={`รูปตามตัวเลือก (${imageGroups.length} กลุ่ม)`}>
            <p className="mb-4 text-sm text-muted-foreground">
              เมื่อลูกค้าเลือกตัวเลือก รูปของกลุ่มนั้นจะแสดงแทนรูปหลัก กลุ่มที่ไม่มีรูปจะใช้รูปหลัก
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              {imageGroups.map((group, gi) => {
                const path = `imageGroups.${gi}.images` as const
                const error = errors.imageGroups?.[gi]?.images

                return (
                  <div key={group.optionIds.join("-")} className="space-y-3 rounded-lg border p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {group.optionIds.map((optionId) => {
                        const v = optionById.get(optionId)
                        return (
                          <span
                            key={optionId}
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm"
                          >
                            {v?.colorHex && (
                              <span
                                className="size-3 rounded-full border"
                                style={{ backgroundColor: v.colorHex }}
                              />
                            )}
                            {v?.name}
                          </span>
                        )
                      })}
                      <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                        {group.images.length}/{MAX_IMAGES}
                      </span>
                    </div>

                    <ImageUpload
                      placeholder="อัปโหลดรูป"
                      value={group.images}
                      multiple
                      disabled={isPending || group.images.length >= MAX_IMAGES}
                      error={!!error}
                      helperText={error?.message}
                      onSelect={(files) => uploadGroupImages(group.optionIds, files)}
                      onRemove={(i) => removeImage(path, i)}
                      onReorder={(from, to) => reorderImages(path, from, to)}
                    />
                  </div>
                )
              })}
            </div>
          </CardBody>
        )}

        <CardBody title={`SKU (${skuFields.length} รายการ)`}>
          <div className="space-y-3">
            <FormTable
              columns={columns}
              data={skuFields}
              getRowId={(row) => row.id}
              rowClassName={(_, i) => (skus[i]?.status === "INACTIVE" ? "opacity-60" : undefined)}
              emptyText="เลือกตัวเลือกและค่าก่อน แล้ว SKU จะถูกสร้างให้อัตโนมัติ"
            />

            {skusError && <p className="text-sm text-destructive">{skusError}</p>}
          </div>
        </CardBody>
      </form>
    </div>
  )
}
