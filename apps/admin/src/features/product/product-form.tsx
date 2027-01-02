"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { Save, X } from "lucide-react"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { Autocomplete } from "@/components/shared/autocomplete"
import { BackButton } from "@/components/shared/back-button"
import { CardBody } from "@/components/shared/card-body"
import { ConflictNotice } from "@/components/shared/conflict-notice"
import { ErrorState } from "@/components/shared/error-state"
import { FormPage } from "@/components/shared/form-page"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { FormTable } from "@/components/shared/form-table"
import { ImageUpload } from "@/components/shared/image-upload"
import { LeaveDialog } from "@/components/shared/leave-dialog"
import { NewTabLink } from "@/components/shared/new-tab-link"
import { RecordNotFound } from "@/components/shared/record-not-found"
import { ActiveBadge } from "@/components/shared/status-badge"
import { StatusSelect } from "@/components/shared/status-select"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { PRODUCT_CATEGORY, productCategoryApi } from "@/features/product-category"
import { PRODUCT_TAG, productTagApi } from "@/features/product-tag"
import { VARIANT_ATTRIBUTE, variantAttributeApi } from "@/features/variant-attribute"
import { useLeaveGuard } from "@/hooks/use-leave-guard"
import { useListPath } from "@/hooks/use-list-path"
import { useCan } from "@/hooks/use-me"
import { useSendOnce } from "@/hooks/use-send-once"
import { handleError, isNotFoundError, isReloadableConflict } from "@/lib/handle-error"
import { MAX_SLUG_LENGTH } from "@/lib/slug"
import { slugFromName } from "@/lib/slug-from-name"
import { cn } from "@/lib/utils"

import { getRemovedSkus } from "./product-sku"
import { skuCodesFromPrefix } from "./product-sku-code"
import { skuColumns } from "./product.columns"
import {
  DEFAULT_VALUES,
  MAX_IMAGES,
  MAX_SKU_PREFIX_LENGTH,
  PRODUCT,
  SALE_STATUS_TEXT,
} from "./product.const"
import { toFormValues, toPayload } from "./product.mapper"
import { productQueries, useSaveProduct } from "./product.queries"
import { PRODUCT_LENGTH, productSchema, type ProductFormValues } from "./product.schema"
import type { ProductType } from "./product.types"
import { RemoveSkusDialog } from "./remove-skus-dialog"
import { useProductAttributes } from "./use-product-attributes"
import { useProductImages } from "./use-product-images"

export function ProductForm({ id }: { id?: string }) {
  const isEdit = !!id
  const canEdit = useCan(PRODUCT.feature, "edit")
  const canAdjustStock = useCan("inventory", "edit")
  const formId = useId()
  const descId = useId()
  const prefixHintId = useId()

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    clearErrors,
    reset,
    formState: { errors, isDirty, isSubmitted, defaultValues },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const images = useWatch({ control, name: "images" })
  const attributes = useWatch({ control, name: "attributes" })
  const imageGroups = useWatch({ control, name: "imageGroups" })
  const skus = useWatch({ control, name: "skus" })
  // fields ไม่เปลี่ยนตอนพิมพ์ในตาราง ฟอร์มจึงไม่ re-render ทั้งหน้า
  // ค่าปริยายของ keyName คือ "id" ซึ่งจะทับ id ของ SKU จาก API
  const { fields: skuFields } = useFieldArray({ control, name: "skus", keyName: "key" })

  // id → { name, colorHex } ใช้แสดงป้ายของแต่ละกลุ่มรูป
  const optionById = useMemo(
    () => new Map(attributes.flatMap((o) => o.options.map((v) => [v.id, v] as const))),
    [attributes],
  )
  const skusError = errors.skus?.root?.message ?? errors.skus?.message ?? errors.status?.message

  const { data, error: loadError, isFetching, refetch } = useQuery(productQueries.detail(id))
  const {
    mutate,
    isPending,
    isSuccess,
    error: saveError,
    reset: clearSaveError,
  } = useSaveProduct(id)
  const listPath = useListPath(PRODUCT.path.list)
  const guard = useLeaveGuard(isDirty && !isSuccess, listPath)

  const send = useSendOnce(mutate)

  const isLocked = !canEdit || isPending
  // แก้ไขได้เมื่อโหลดข้อมูลเดิมแล้วเท่านั้น ไม่งั้นค่าเริ่มต้นของฟอร์มจะไปทับข้อมูลเดิม
  const isReady = !isEdit || !!data
  const hasConflict = isEdit && isReloadableConflict(saveError)
  const conflictRef = useRef<HTMLDivElement>(null)

  // เทียบกับชุดที่ฟอร์มโหลดไป ไม่ใช่ data ซึ่งอาจถูกโหลดใหม่ระหว่างที่กำลังแก้
  const saved = defaultValues as ProductFormValues
  const savedSkus = saved.skus.filter((s) => s.id)
  const stockOf = useMemo(() => new Map(data?.skus.map((s) => [s.id, s.stock])), [data])

  const loadedRef = useRef<ProductType.ProductDetail>(undefined)
  useEffect(() => {
    // จำว่าโหลดชุดไหนไปแล้ว เพราะ isDirty กลับเป็น false ได้ระหว่างพิมพ์ แล้ว reset จะทำให้ช่องในตารางเสียโฟกัส
    if (!data || isDirty || data === loadedRef.current) return
    loadedRef.current = data
    reset(toFormValues(data))
    clearSaveError()
  }, [data, isDirty, reset, clearSaveError])

  const loadLatest = async () => {
    const latest = await refetch()
    if (!latest.isSuccess) {
      toast.error(handleError(latest.error))
      return
    }
    loadedRef.current = latest.data
    reset(toFormValues(latest.data))
    clearSaveError()
  }

  const { onPrefixChange, onSkuChange } = useMemo(
    () => skuCodesFromPrefix({ getValues, setValue }),
    [getValues, setValue],
  )

  const columns = useMemo(
    () =>
      skuColumns({
        control,
        register,
        errors,
        attributes,
        stockOf,
        disabled: isPending,
        canEdit,
        canAdjustStock,
        onSkuChange,
      }),
    [
      control,
      register,
      errors,
      attributes,
      stockOf,
      isPending,
      canEdit,
      canAdjustStock,
      onSkuChange,
    ],
  )

  /** ค่าที่รอยืนยันก่อนบันทึก เพราะมี SKU เดิมหายไป */
  const [confirming, setConfirming] = useState<ProductFormValues | null>(null)
  const removedSkus = getRemovedSkus(savedSkus, confirming?.skus ?? skus).map((s) => ({
    ...s,
    stock: stockOf.get(s.id!) ?? s.stock,
  }))

  const save = (values: ProductFormValues) => {
    if (!canEdit) return
    send(toPayload(values), {
      onSuccess: () => {
        toast.success("บันทึกข้อมูลสำเร็จ")
        // รายการที่เพิ่งสร้างอาจไม่ตรงกับตัวกรองเดิม จึงกลับไปรายการแบบไม่กรอง
        guard.leaveSaved(isEdit ? listPath : PRODUCT.path.list)
      },
      onError: (error) => {
        if (!isEdit || !isReloadableConflict(error)) toast.error(handleError(error))
      },
    })
  }

  const onSubmit = (values: ProductFormValues) => {
    if (getRemovedSkus(savedSkus, values.skus).length > 0) setConfirming(values)
    else save(values)
  }

  // slug ของสินค้าเดิมอาจถูกใช้เป็นลิงก์อยู่ จึงตามชื่อเฉพาะตอนสร้าง
  const { onNameChange, onSlugChange } = slugFromName({ getValues, setValue })

  const { isUploading, uploadImages, uploadGroupImages, removeImage, reorderImages } =
    useProductImages({ getValues, setValue })
  const {
    canSelect,
    changeAttributes,
    removeAttribute,
    toggleValue,
    toggleAllValues,
    toggleImageAttribute,
  } = useProductAttributes({
    getValues,
    setValue,
    clearErrors,
    savedSkus,
    savedAttributes: saved.attributes,
    savedImageGroups: saved.imageGroups,
  })

  // ไม่ซ่อนฟอร์มที่กรอกค้างไว้ เพราะผู้ใช้อาจยังต้องคัดลอกสิ่งที่พิมพ์
  if (isNotFoundError(loadError) && !isDirty) return <RecordNotFound config={PRODUCT} />

  return (
    <FormPage
      title={PRODUCT.text(isEdit ? "update" : "create")}
      actions={
        <>
          <BackButton onClick={() => guard.requestLeave(listPath)} />
          <Button
            type="submit"
            form={formId}
            disabled={!isReady || isLocked || isUploading || (isEdit && !isDirty)}
          >
            <Save />
            {isUploading ? "กำลังอัปโหลดรูป..." : isPending ? "กำลังบันทึก..." : "บันทึก"}
          </Button>
        </>
      }
    >
      {!canEdit && <ViewOnlyNotice hasUnsaved={isDirty} />}

      {hasConflict && (
        <ConflictNotice
          ref={conflictRef}
          message={handleError(saveError)}
          isLoading={isFetching}
          onReload={loadLatest}
        />
      )}

      {!isReady ? (
        <CardBody title="ข้อมูลสินค้า">
          {isFetching ? <FormSkeleton fields={3} /> : <ErrorState onRetry={refetch} />}
        </CardBody>
      ) : (
        <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <CardBody
            title="ข้อมูลสินค้า"
            action={
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <StatusSelect
                    value={field.value}
                    disabled={!canEdit}
                    statusText={SALE_STATUS_TEXT}
                    onChange={field.onChange}
                  />
                )}
              />
            }
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                {...register("name", {
                  onChange: (e) => {
                    if (!isEdit) onNameChange(e.target.value, isSubmitted)
                  },
                })}
                readOnly={!canEdit}
                required
                label="ชื่อสินค้า"
                maxLength={PRODUCT_LENGTH.name}
                placeholder="กรุณากรอกชื่อสินค้า"
                helperText={errors.name?.message}
                error={!!errors.name}
              />

              <Input
                {...register("slug", {
                  onChange: (e) => {
                    if (!isEdit) onSlugChange(e.target.value)
                  },
                })}
                readOnly={!canEdit}
                required
                label="Slug"
                maxLength={MAX_SLUG_LENGTH}
                placeholder="เช่น basic-cotton-tee"
                helperText={
                  errors.slug?.message ??
                  (isEdit ? "ใช้ใน URL ของหน้าสินค้า" : "ใช้ใน URL ของหน้าสินค้า สร้างจากชื่อให้อัตโนมัติ")
                }
                error={!!errors.slug}
              />

              <div className="flex flex-col gap-1 md:col-span-2">
                <label htmlFor={descId} className="text-sm font-medium">
                  รายละเอียดสินค้า <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span>
                </label>
                <Textarea
                  id={descId}
                  maxLength={PRODUCT_LENGTH.description}
                  rows={5}
                  placeholder="กรอกรายละเอียดสินค้า"
                  {...register("description")}
                  readOnly={!canEdit}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description.message}</p>
                )}
              </div>
            </div>
          </CardBody>

          <CardBody
            title="จัดหมวดหมู่"
            action={
              <div className="flex flex-wrap gap-4">
                <NewTabLink href={PRODUCT_CATEGORY.path.list}>จัดการหมวดหมู่</NewTabLink>
                <NewTabLink href={PRODUCT_TAG.path.list}>จัดการแท็ก</NewTabLink>
              </div>
            }
          >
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
                    disabled={!canEdit}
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
                    disabled={!canEdit}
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
              disabled={isLocked || images.length >= MAX_IMAGES}
              onSelect={(files) => uploadImages(files)}
              onRemove={canEdit ? (i) => removeImage("images", i) : undefined}
              onReorder={(from, to) => reorderImages("images", from, to)}
              primaryBadge="รูปหลัก"
            />
          </CardBody>

          <CardBody
            title="คุณลักษณะ"
            action={<NewTabLink href={VARIANT_ATTRIBUTE.path.list}>จัดการคุณลักษณะ</NewTabLink>}
          >
            <div className="space-y-4">
              <Autocomplete
                label="คุณลักษณะ"
                placeholder="เลือกคุณลักษณะ เช่น สี ไซส์ (ไม่บังคับ)"
                options={(search) => variantAttributeApi.getOptions({ search })}
                value={attributes.map(({ attributeId, name }) => ({
                  value: attributeId,
                  label: name,
                }))}
                onChange={changeAttributes}
                multiple
                clearable
                disabled={isLocked}
                error={!!errors.attributes?.message}
                helperText={errors.attributes?.message}
              />

              {attributes.length > 0 && (
                <div className="space-y-3">
                  {attributes.map((attribute, index) => {
                    const selected = new Set(attribute.selectedOptionIds)
                    const allSelected = attribute.options.every(
                      (o) => selected.has(o.id) || !canSelect(attribute, o.id),
                    )
                    const error = errors.attributes?.[index]?.selectedOptionIds?.message

                    return (
                      <div key={attribute.attributeId} className="space-y-3 rounded-lg border p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-medium">{attribute.name}</h4>
                          {attribute.status === "INACTIVE" && <ActiveBadge status="INACTIVE" />}
                          <span className="text-xs text-muted-foreground tabular-nums">
                            เลือก {selected.size}/{attribute.options.length}
                          </span>

                          <label className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                            <input
                              type="checkbox"
                              className="size-4 accent-primary"
                              checked={attribute.showImage}
                              disabled={isLocked}
                              onChange={() => toggleImageAttribute(index)}
                            />
                            ใช้รูปตามตัวเลือกนี้
                          </label>

                          <div className="ml-auto flex gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isLocked}
                              onClick={() => toggleAllValues(index, !allSelected)}
                            >
                              {allSelected ? "ล้างที่เลือก" : "เลือกทั้งหมด"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-muted-foreground hover:text-destructive"
                              aria-label={`เอาคุณลักษณะ${attribute.name}ออก`}
                              disabled={isLocked}
                              onClick={() => removeAttribute(index)}
                            >
                              <X className="size-4" />
                            </Button>
                          </div>
                        </div>

                        {attribute.status === "INACTIVE" && (
                          <p className="text-sm text-muted-foreground">
                            ใช้ตัวเลือกเดิมต่อได้ แต่เลือกเพิ่มไม่ได้
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {attribute.options.map((v) => {
                            const checked = selected.has(v.id)
                            return (
                              <button
                                key={v.id}
                                type="button"
                                aria-pressed={checked}
                                disabled={isLocked || (!checked && !canSelect(attribute, v.id))}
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
                    <div
                      key={group.optionIds.join("-")}
                      className="space-y-3 rounded-lg border p-4"
                    >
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
                        disabled={isLocked || group.images.length >= MAX_IMAGES}
                        error={!!error}
                        helperText={error?.message}
                        onSelect={(files) => uploadGroupImages(group.optionIds, files)}
                        onRemove={canEdit ? (i) => removeImage(path, i) : undefined}
                        onReorder={(from, to) => reorderImages(path, from, to)}
                      />
                    </div>
                  )
                })}
              </div>
            </CardBody>
          )}

          <CardBody title={`SKU (${skuFields.length} รายการ)`}>
            <div className="space-y-4">
              <div className="max-w-md">
                <Input
                  {...register("skuPrefix", {
                    onChange: (e) => onPrefixChange(e.target.value, savedSkus, isSubmitted),
                  })}
                  label="รหัสนำหน้า SKU"
                  maxLength={MAX_SKU_PREFIX_LENGTH}
                  aria-describedby={prefixHintId}
                  placeholder="เช่น CK-STR (ไม่บังคับ)"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  readOnly={!canEdit}
                  disabled={isPending}
                  className="uppercase placeholder:normal-case"
                  helperText={errors.skuPrefix?.message}
                  error={!!errors.skuPrefix}
                />
                <p id={prefixHintId} className="mt-1 text-sm text-muted-foreground">
                  {isEdit
                    ? "ใช้เสนอรหัสให้ SKU ที่เพิ่มใหม่ รหัสของ SKU ที่บันทึกแล้วไม่เปลี่ยน"
                    : "ใช้ขึ้นต้นรหัส SKU ที่เสนอให้ แก้รหัสเองในตารางได้"}
                </p>
              </div>

              <FormTable
                columns={columns}
                data={skuFields}
                getRowId={(row) => row.key}
                rowClassName={(_, i) => (skus[i]?.status === "INACTIVE" ? "opacity-60" : undefined)}
                emptyText="เลือกตัวเลือกและค่าก่อน แล้ว SKU จะถูกสร้างให้อัตโนมัติ"
              />

              {skusError && <p className="text-sm text-destructive">{skusError}</p>}
            </div>
          </CardBody>
        </form>
      )}

      <RemoveSkusDialog
        open={!!confirming}
        skus={removedSkus}
        attributes={saved.attributes}
        onConfirm={() => {
          if (confirming) save(confirming)
          setConfirming(null)
        }}
        onClose={() => setConfirming(null)}
        // API ตอบ 409 ได้ก่อนกล่องปิดเสร็จ ถ้าย้ายโฟกัสกลับไปที่ปุ่มบันทึกจะแย่งจากข้อความ
        getReturnFocus={() => (document.activeElement === conflictRef.current ? false : null)}
      />

      <LeaveDialog
        open={guard.isAsking && !isSuccess}
        description="สิ่งที่กรอกไว้จะหายไป"
        onStay={guard.stay}
        onLeave={guard.leave}
      />
    </FormPage>
  )
}
