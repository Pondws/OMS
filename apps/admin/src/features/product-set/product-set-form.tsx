"use client"

import { useEffect, useId, useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { Save } from "lucide-react"
import { Controller, FormProvider, useController, useForm, type FieldPath } from "react-hook-form"
import { toast } from "sonner"

import { BackButton } from "@/components/shared/back-button"
import { CardBody } from "@/components/shared/card-body"
import { ConflictNotice } from "@/components/shared/conflict-notice"
import { ErrorState } from "@/components/shared/error-state"
import { FormPage } from "@/components/shared/form-page"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { ImageUpload } from "@/components/shared/image-upload"
import { LeaveDialog } from "@/components/shared/leave-dialog"
import { RecordNotFound } from "@/components/shared/record-not-found"
import { StatusSelect } from "@/components/shared/status-select"
import { TextareaField } from "@/components/shared/textarea-field"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SALE_STATUS_TEXT } from "@/features/product/product.const"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { useLeaveGuard } from "@/hooks/use-leave-guard"
import { useListPath } from "@/hooks/use-list-path"
import { useCan } from "@/hooks/use-me"
import { useSendOnce } from "@/hooks/use-send-once"
import {
  getFieldErrors,
  handleError,
  isNotFoundError,
  isReloadableConflict,
} from "@/lib/handle-error"
import { MAX_IMAGE_MB } from "@/lib/upload-image-api"

import { PRODUCT_SET, SET_LENGTH } from "./product-set.const"
import { toFormValues, toPayload } from "./product-set.mapper"
import {
  productSetQueries,
  useSaveProductSet,
  useUploadProductSetImage,
} from "./product-set.queries"
import { DEFAULT_VALUES, productSetSchema, type ProductSetFormValues } from "./product-set.schema"
import type { ProductSetType } from "./product-set.types"
import { SetGroupsField } from "./set-groups-field"
import { SetPriceSummary } from "./set-price-summary"

/** ช่องที่ API บอกว่าผิดและมีที่แสดงข้อความในฟอร์ม */
const FORM_FIELD = /^(name|description|price|groups)(\.|$)/

export function ProductSetForm({ id }: { id?: string }) {
  const isEdit = !!id
  const canEdit = useCan(PRODUCT_SET.feature, "edit")
  const formId = useId()
  const descriptionId = useId()

  const form = useForm<ProductSetFormValues>({
    resolver: zodResolver(productSetSchema),
    defaultValues: DEFAULT_VALUES,
    // ช่องที่ผิดอาจเป็นรายการสินค้าซึ่งไม่ใช่ input จึงย้ายโฟกัสเอง
    shouldFocusError: false,
  })
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = form
  const { field: imageField } = useController({ control, name: "image" })
  const { ref: formRef, focusInvalid } = useFocusInvalid<HTMLFormElement>()

  const { data, error: loadError, isFetching, refetch } = useQuery(productSetQueries.detail(id))
  const {
    mutate,
    isPending,
    isSuccess,
    error: saveError,
    reset: clearSaveError,
  } = useSaveProductSet(id)
  const upload = useUploadProductSetImage()
  const listPath = useListPath(PRODUCT_SET.path.list)
  const guard = useLeaveGuard(isDirty && !isSuccess, listPath)
  const send = useSendOnce(mutate)

  // แก้ไขได้เมื่อโหลดข้อมูลเดิมแล้วเท่านั้น ไม่งั้นค่าเริ่มต้นของฟอร์มจะไปทับข้อมูลเดิม
  const isReady = !isEdit || !!data
  const hasConflict = isEdit && isReloadableConflict(saveError)

  const loadedRef = useRef<ProductSetType.ProductSet>(undefined)
  useEffect(() => {
    // จำว่าโหลดชุดไหนไปแล้ว เพราะ isDirty กลับเป็น false ได้ระหว่างพิมพ์ แล้ว reset จะทำให้ช่องเสียโฟกัส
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

  const onSubmit = (values: ProductSetFormValues) => {
    if (!canEdit) return
    send(toPayload(values), {
      onSuccess: () => {
        toast.success("บันทึกข้อมูลสำเร็จ")
        // รายการที่เพิ่งสร้างอาจไม่ตรงกับตัวกรองเดิม จึงกลับไปรายการแบบไม่กรอง
        guard.leaveSaved(isEdit ? listPath : PRODUCT_SET.path.list)
      },
      onError: (error) => {
        if (isEdit && isReloadableConflict(error)) return
        const fieldErrors = getFieldErrors(error).filter(({ field }) => FORM_FIELD.test(field))
        if (!fieldErrors.length) {
          toast.error(handleError(error))
          return
        }
        fieldErrors.forEach(({ field, message }) =>
          setError(field as FieldPath<ProductSetFormValues>, { message }),
        )
        focusInvalid()
      },
    })
  }

  // ไม่ซ่อนฟอร์มที่กรอกค้างไว้ เพราะผู้ใช้อาจยังต้องคัดลอกสิ่งที่พิมพ์
  if (isNotFoundError(loadError) && !isDirty) return <RecordNotFound config={PRODUCT_SET} />

  return (
    <FormProvider {...form}>
      <FormPage
        title={PRODUCT_SET.text(isEdit ? "update" : "create")}
        actions={
          <>
            <BackButton onClick={() => guard.requestLeave(listPath)} />
            <Button
              type="submit"
              form={formId}
              disabled={
                !canEdit || !isReady || isPending || upload.isPending || (isEdit && !isDirty)
              }
            >
              <Save />
              {upload.isPending ? "กำลังอัปโหลดรูป..." : isPending ? "กำลังบันทึก..." : "บันทึก"}
            </Button>
          </>
        }
      >
        {!canEdit && <ViewOnlyNotice hasUnsaved={isDirty} />}

        {hasConflict && (
          <ConflictNotice
            message={handleError(saveError)}
            isLoading={isFetching}
            onReload={loadLatest}
          />
        )}

        {!isReady ? (
          <CardBody title="ข้อมูลเซ็ต">
            {isFetching ? <FormSkeleton fields={3} /> : <ErrorState onRetry={refetch} />}
          </CardBody>
        ) : (
          <form
            id={formId}
            ref={formRef}
            onSubmit={handleSubmit(onSubmit, focusInvalid)}
            className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]"
            noValidate
          >
            <div className="min-w-0 space-y-4">
              <CardBody
                title="ข้อมูลเซ็ต"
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
                <div className="space-y-4">
                  <Input
                    {...register("name")}
                    required
                    label="ชื่อเซ็ต"
                    maxLength={SET_LENGTH.name}
                    placeholder="เช่น เซ็ตปีใหม่"
                    readOnly={!canEdit}
                    error={!!errors.name}
                    helperText={errors.name?.message}
                  />
                  <div className="space-y-1">
                    <Label htmlFor={descriptionId}>
                      คำอธิบาย <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span>
                    </Label>
                    <TextareaField
                      {...register("description")}
                      id={descriptionId}
                      rows={3}
                      maxLength={SET_LENGTH.description}
                      readOnly={!canEdit}
                      error={errors.description?.message}
                    />
                  </div>
                  <ImageUpload
                    label={
                      <>
                        รูปเซ็ต <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span>
                      </>
                    }
                    helperText={`JPEG, PNG หรือ WebP ไม่เกิน ${MAX_IMAGE_MB} MB`}
                    value={imageField.value ? [imageField.value] : []}
                    uploading={upload.isPending}
                    disabled={!canEdit || isPending}
                    onSelect={([file]) => uploadImage(file)}
                    onRemove={canEdit ? () => imageField.onChange(null) : undefined}
                  />
                </div>
              </CardBody>

              <SetGroupsField canEdit={canEdit} />
            </div>

            <div className="lg:sticky lg:top-18">
              <CardBody title="ราคา">
                <div className="space-y-4">
                  <Input
                    {...register("price")}
                    required
                    moneyOnly
                    label="ราคาเซ็ต (บาท)"
                    placeholder="0"
                    readOnly={!canEdit}
                    className="text-right tabular-nums"
                    error={!!errors.price}
                    helperText={errors.price?.message}
                  />
                  <SetPriceSummary />
                </div>
              </CardBody>
            </div>
          </form>
        )}

        <LeaveDialog
          open={guard.isAsking && !isSuccess}
          description="สิ่งที่กรอกไว้จะหายไป"
          onStay={guard.stay}
          onLeave={guard.leave}
        />
      </FormPage>
    </FormProvider>
  )
}
