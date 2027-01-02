"use client"

import { useEffect, useId } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { ArrowDown, ArrowUp, CirclePlus, Save, Trash } from "lucide-react"
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm,
  useFormContext,
  useWatch,
} from "react-hook-form"
import { toast } from "sonner"

import { BackButton } from "@/components/shared/back-button"
import { CardBody } from "@/components/shared/card-body"
import { ConflictNotice } from "@/components/shared/conflict-notice"
import { ErrorState } from "@/components/shared/error-state"
import { FormPage } from "@/components/shared/form-page"
import { FormSelect } from "@/components/shared/form-select"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { LeaveDialog } from "@/components/shared/leave-dialog"
import { RecordNotFound } from "@/components/shared/record-not-found"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useLeaveGuard } from "@/hooks/use-leave-guard"
import { useListPath } from "@/hooks/use-list-path"
import { useCan } from "@/hooks/use-me"
import { useSendOnce } from "@/hooks/use-send-once"
import {
  getFieldError,
  handleError,
  isConflictError,
  isNotFoundError,
  isReloadableConflict,
} from "@/lib/handle-error"
import { Helper } from "@/lib/helper-function"
import { STATUS } from "@/lib/options"

import {
  getCodeLock,
  MAX_ATTRIBUTE_CODE,
  MAX_OPTION_CODE,
  suggestAttributeCode,
  suggestOptionCode,
} from "./variant-attribute.code"
import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"
import { useSaveVariantAttribute, variantAttributeQueries } from "./variant-attribute.queries"
import {
  DEFAULT_HEX,
  DEFAULT_VALUES,
  DISPLAY_TYPE_LABEL,
  EMPTY_OPTION,
  MAX_NAME_LENGTH,
  MAX_OPTIONS,
  shouldLoadData,
  toFormValues,
  toPayload,
  variantAttributeSchema,
  type VariantAttributeFormValues,
} from "./variant-attribute.schema"
import { VariantAttributeType } from "./variant-attribute.types"

const DISPLAY_TYPE_OPTIONS: {
  value: VariantAttributeType.DisplayType
  description: string
  preview: React.ReactNode
}[] = [
  {
    value: "TEXT",
    description: "กรอกแค่ชื่อตัวเลือก เหมาะกับไซส์ วัสดุ",
    preview: (
      <span className="flex flex-wrap gap-1.5" aria-hidden>
        <span className="rounded-md border px-2.5 py-0.5 text-xs">S</span>
        <span className="rounded-md border border-primary bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
          M
        </span>
        <span className="rounded-md border px-2.5 py-0.5 text-xs">L</span>
      </span>
    ),
  },
  {
    value: "CIRCLE",
    description: "กรอกชื่อและรหัสสีให้แต่ละตัวเลือก",
    preview: (
      <span className="flex gap-2 pt-0.5" aria-hidden>
        <span className="size-4 rounded-full bg-zinc-900 ring-2 ring-zinc-900 ring-offset-2" />
        <span className="size-4 rounded-full border border-black/15 bg-white" />
        <span className="size-4 rounded-full bg-blue-900" />
      </span>
    ),
  },
]

function DisplayTypeField({ disabled }: { disabled: boolean }) {
  const radioId = useId()
  const { control } = useFormContext<VariantAttributeFormValues>()

  return (
    <fieldset className="@container flex min-w-0 flex-col gap-3">
      <legend className="mb-3 text-sm font-medium">รูปแบบการแสดงในหน้าร้าน</legend>
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <RadioGroup
            value={field.value}
            disabled={disabled}
            onValueChange={(value) => field.onChange(value as VariantAttributeType.DisplayType)}
            className="grid grid-cols-1 gap-3 @lg:grid-cols-2"
          >
            {DISPLAY_TYPE_OPTIONS.map((opt) => {
              const descId = `${radioId}-${opt.value}-desc`
              return (
                <label
                  key={opt.value}
                  className="relative flex cursor-pointer items-start gap-3 rounded-md border border-input p-4 shadow-xs outline-none has-data-checked:border-primary has-data-checked:bg-accent/40 has-data-disabled:cursor-not-allowed"
                >
                  <RadioGroupItem
                    value={opt.value}
                    aria-describedby={descId}
                    className="mt-0.5 size-5 [&_[data-slot=radio-group-indicator]>span]:size-2.5"
                  />
                  <div className="grid min-w-0 gap-1.5">
                    <span className="text-sm font-medium">{DISPLAY_TYPE_LABEL[opt.value]}</span>
                    <span id={descId} className="text-xs text-muted-foreground">
                      {opt.description}
                    </span>
                    {opt.preview}
                  </div>
                </label>
              )
            })}
          </RadioGroup>
        )}
      />
    </fieldset>
  )
}

const CODE_INPUT = "uppercase placeholder:normal-case read-only:bg-muted"

type OptionRowProps = {
  index: number
  isCircle: boolean
  canEdit: boolean
  isFirst: boolean
  isLast: boolean
  /** ไม่มี = ตัวเลือกใหม่ */
  saved?: VariantAttributeType.VariantAttributeDetail["options"][number]
  canRemove: boolean
  onMoveUp: () => void
  onMoveDown: () => void
  onRemove: () => void
}

function OptionRow({
  index,
  isCircle,
  canEdit,
  isFirst,
  isLast,
  saved,
  canRemove,
  onMoveUp,
  onMoveDown,
  onRemove,
}: OptionRowProps) {
  const {
    control,
    register,
    getValues,
    setValue,
    formState: { errors, isSubmitted },
  } = useFormContext<VariantAttributeFormValues>()
  const inUseId = useId()
  const codeLockId = useId()
  const inUse = !!saved?.inUse
  const codeLock = getCodeLock(saved, useWatch({ control, name: `options.${index}.code` }))
  const no = index + 1
  const nameError = errors.options?.[index]?.name
  const codeError = errors.options?.[index]?.code

  const fillCode = (name: string) => {
    if (getValues(`options.${index}.codeEdited`)) return
    setValue(`options.${index}.code`, suggestOptionCode(name), {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    })
  }

  return (
    <li className="flex items-start gap-2">
      <span className="w-6 shrink-0 pt-2 pointer-coarse:pt-3 text-right text-sm tabular-nums text-muted-foreground">
        {no}
      </span>

      <div className="flex min-w-0 flex-1 flex-wrap items-start gap-2">
        {isCircle && (
          <Controller
            control={control}
            name={`options.${index}.colorHex`}
            render={({ field, fieldState }) => (
              <div className="flex w-44 max-w-full gap-1.5">
                <input
                  type="color"
                  aria-label={`เลือกสีของตัวเลือกที่ ${no}`}
                  value={Helper.safeHex(field.value, DEFAULT_HEX)}
                  disabled={!canEdit}
                  onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                  className="h-9 pointer-coarse:h-11 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1 disabled:cursor-not-allowed"
                />
                <Input
                  value={field.value}
                  readOnly={!canEdit}
                  onChange={(e) => field.onChange(Helper.normalizeHex(e.target.value))}
                  onBlur={field.onBlur}
                  aria-label={`รหัสสีของตัวเลือกที่ ${no}`}
                  placeholder="#000000"
                  className="font-mono uppercase"
                  helperText={fieldState.error?.message}
                  error={!!fieldState.error}
                />
              </div>
            )}
          />
        )}

        <div className="min-w-0 flex-1 basis-40">
          <Input
            {...register(`options.${index}.name`, { onChange: (e) => fillCode(e.target.value) })}
            maxLength={MAX_NAME_LENGTH}
            readOnly={!canEdit}
            aria-label={`ชื่อตัวเลือกที่ ${no}`}
            placeholder={isCircle ? "เช่น แดง" : "เช่น S, M, L"}
            helperText={nameError?.message}
            error={!!nameError}
          />
          {inUse && (
            <p id={inUseId} className="mt-1 text-sm text-muted-foreground">
              มีสินค้าใช้อยู่ ลบไม่ได้
            </p>
          )}
        </div>

        <div className="min-w-0 basis-36 max-md:grow">
          <Input
            {...register(`options.${index}.code`, {
              onChange: () => setValue(`options.${index}.codeEdited`, true),
            })}
            aria-label={`รหัสตัวเลือกที่ ${no}`}
            maxLength={MAX_OPTION_CODE}
            aria-describedby={codeLock ? codeLockId : undefined}
            placeholder="รหัส เช่น 2LB"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            readOnly={!canEdit || codeLock?.readOnly}
            className={CODE_INPUT}
            helperText={codeError?.message}
            error={!!codeError}
          />
          {codeLock && (
            <p id={codeLockId} className="mt-1 text-sm text-muted-foreground">
              {codeLock.reason}
            </p>
          )}
        </div>

        <div className="ml-auto flex max-w-full flex-wrap">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`เลื่อนตัวเลือกที่ ${no} ขึ้น`}
            disabled={!canEdit || isFirst}
            onClick={onMoveUp}
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`เลื่อนตัวเลือกที่ ${no} ลง`}
            disabled={!canEdit || isLast}
            onClick={onMoveDown}
          >
            <ArrowDown />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            aria-label={`ลบตัวเลือกที่ ${no}`}
            aria-describedby={inUse ? inUseId : undefined}
            disabled={!canEdit || inUse || !canRemove}
            onClick={onRemove}
          >
            <Trash />
          </Button>
        </div>
      </div>
    </li>
  )
}

export function VariantAttributeForm({ id }: { id?: string }) {
  const isEdit = !!id
  const canEdit = useCan(VARIANT_ATTRIBUTE.feature, "edit")
  const formId = useId()
  const codeHintId = useId()

  const form = useForm<VariantAttributeFormValues>({
    resolver: zodResolver(variantAttributeSchema),
    defaultValues: DEFAULT_VALUES,
  })
  const {
    control,
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitted },
  } = form

  // ค่าปริยายของ keyName คือ "id" ซึ่งจะทับ id ของตัวเลือกจาก API
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "options",
    keyName: "key",
  })
  const isCircle = useWatch({ control, name: "type" }) === "CIRCLE"
  const listError = errors.options?.root?.message ?? errors.options?.message

  const {
    data,
    error: loadError,
    isFetching,
    refetch,
  } = useQuery(variantAttributeQueries.detail(id))
  const {
    mutate,
    isPending,
    isSuccess,
    error: saveError,
    reset: clearSaveError,
  } = useSaveVariantAttribute(id)
  const listPath = useListPath(VARIANT_ATTRIBUTE.path.list)
  const guard = useLeaveGuard(isDirty && !isSuccess, listPath)

  const send = useSendOnce(mutate)

  // แก้ไขได้เมื่อโหลดข้อมูลเดิมแล้วเท่านั้น ไม่งั้นค่าเริ่มต้นของฟอร์มจะไปทับข้อมูลเดิม
  const isReady = !isEdit || !!data
  const hasConflict = isEdit && isReloadableConflict(saveError)
  const codeLock = getCodeLock(data, useWatch({ control, name: "code" }))

  useEffect(() => {
    if (data && shouldLoadData(data, getValues("updatedAt"), isDirty)) {
      reset(toFormValues(data))
      clearSaveError()
    }
  }, [data, isDirty, getValues, reset, clearSaveError])

  const loadLatest = async () => {
    const latest = await refetch()
    if (!latest.isSuccess) {
      toast.error(handleError(latest.error))
      return
    }
    reset(toFormValues(latest.data))
    clearSaveError()
  }

  const fillCode = (name: string) => {
    if (getValues("codeEdited")) return
    setValue("code", suggestAttributeCode(name), {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    })
  }

  const onSubmit = (values: VariantAttributeFormValues) => {
    if (!canEdit) return
    send(toPayload(values), {
      onSuccess: () => {
        toast.success("บันทึกข้อมูลสำเร็จ")
        // รายการที่เพิ่งสร้างอาจไม่ตรงกับตัวกรองเดิม จึงกลับไปรายการแบบไม่กรอง
        guard.leaveSaved(isEdit ? listPath : VARIANT_ATTRIBUTE.path.list)
      },
      onError: (error) => {
        const codeError = isConflictError(error) && getFieldError(error, "code")
        if (codeError) {
          setError("code", { message: codeError }, { shouldFocus: true })
          return
        }
        if (!isEdit || !isReloadableConflict(error)) toast.error(handleError(error))
      },
    })
  }

  // ไม่ซ่อนฟอร์มที่กรอกค้างไว้ เพราะผู้ใช้อาจยังต้องคัดลอกสิ่งที่พิมพ์
  if (isNotFoundError(loadError) && !isDirty) return <RecordNotFound config={VARIANT_ATTRIBUTE} />

  return (
    <FormProvider {...form}>
      <FormPage
        title={VARIANT_ATTRIBUTE.text(isEdit ? "update" : "create")}
        actions={
          <>
            <BackButton onClick={() => guard.requestLeave(listPath)} />
            <Button
              type="submit"
              form={formId}
              disabled={!canEdit || !isReady || isPending || (isEdit && !isDirty)}
            >
              <Save />
              {isPending ? "กำลังบันทึก..." : "บันทึก"}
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
          <CardBody title="ข้อมูลคุณลักษณะ">
            {isFetching ? <FormSkeleton fields={3} /> : <ErrorState onRetry={refetch} />}
          </CardBody>
        ) : (
          <form
            id={formId}
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
            noValidate
          >
            <CardBody
              title="ข้อมูลคุณลักษณะ"
              action={
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <FormSelect
                      options={STATUS}
                      value={field.value}
                      disabled={!canEdit}
                      onChange={(value) => {
                        if (value === "ACTIVE" || value === "INACTIVE") field.onChange(value)
                      }}
                    />
                  )}
                />
              }
            >
              <div className="flex flex-col gap-6">
                <Input
                  {...register("name", { onChange: (e) => fillCode(e.target.value) })}
                  maxLength={MAX_NAME_LENGTH}
                  readOnly={!canEdit}
                  label="ชื่อคุณลักษณะ"
                  required
                  placeholder="เช่น สี, ไซส์, วัสดุ"
                  helperText={errors.name?.message}
                  error={!!errors.name}
                />
                <div>
                  <Input
                    {...register("code", { onChange: () => setValue("codeEdited", true) })}
                    maxLength={MAX_ATTRIBUTE_CODE}
                    label="รหัสคุณลักษณะ"
                    required
                    aria-describedby={codeHintId}
                    placeholder="เช่น SIZE"
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    readOnly={!canEdit || codeLock?.readOnly}
                    className={CODE_INPUT}
                    helperText={errors.code?.message}
                    error={!!errors.code}
                  />
                  <p id={codeHintId} className="mt-1 text-sm text-muted-foreground">
                    {codeLock?.reason ?? "ใช้ A–Z 0–9 และ _ ไม่เกิน 20 ตัว เปลี่ยนไม่ได้เมื่อมีสินค้าใช้แล้ว"}
                  </p>
                </div>
                <DisplayTypeField disabled={!canEdit} />
              </div>
            </CardBody>

            <CardBody title="ตัวเลือกสินค้า">
              <p className="mb-3 text-sm text-muted-foreground">
                {isCircle
                  ? "กรอกชื่อและรหัสสี ลำดับในรายการนี้คือลำดับที่แสดงในหน้าร้าน"
                  : "ชื่อตัวเลือกคือข้อความบนปุ่ม ลำดับในรายการนี้คือลำดับที่แสดงในหน้าร้าน"}{" "}
                รหัสใช้ A–Z และ 0–9 ไม่เกิน 10 ตัว เปลี่ยนไม่ได้เมื่อมีสินค้าใช้แล้ว
              </p>

              <ol className="flex flex-col gap-2">
                {fields.map((field, index) => (
                  <OptionRow
                    key={field.key}
                    index={index}
                    isCircle={isCircle}
                    canEdit={canEdit}
                    isFirst={index === 0}
                    isLast={index === fields.length - 1}
                    saved={data?.options.find((o) => o.id === field.id)}
                    canRemove={fields.length > 1}
                    onMoveUp={() => move(index, index - 1)}
                    onMoveDown={() => move(index, index + 1)}
                    onRemove={() => remove(index)}
                  />
                ))}
              </ol>

              {listError && <p className="mt-2 text-sm text-destructive">{listError}</p>}

              <Button
                type="button"
                variant="outline"
                className="mt-4"
                disabled={!canEdit || fields.length >= MAX_OPTIONS}
                onClick={() => append(EMPTY_OPTION)}
              >
                <CirclePlus />
                เพิ่มตัวเลือก
              </Button>
            </CardBody>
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
