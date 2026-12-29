"use client"

import { useRouter } from "next/navigation"
import { useEffect, useId, useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { ArrowDown, ArrowLeft, ArrowUp, CirclePlus, Save, Trash } from "lucide-react"
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm,
  useFormContext,
  useWatch,
} from "react-hook-form"
import { toast } from "sonner"

import { CardBody } from "@/components/shared/card-body"
import { ErrorState } from "@/components/shared/error-state"
import { FormPage } from "@/components/shared/form-page"
import { FormSelect } from "@/components/shared/form-select"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { getFieldError, handleError, isConflictError } from "@/lib/handle-error"
import { Helper } from "@/lib/helper-function"
import { STATUS } from "@/lib/options"

import { suggestAttributeCode, suggestOptionCode } from "./variant-attribute.code"
import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"
import { useSaveVariantAttribute, variantAttributeQueries } from "./variant-attribute.queries"
import {
  DEFAULT_HEX,
  DEFAULT_VALUES,
  DISPLAY_TYPE_LABEL,
  EMPTY_OPTION,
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
      <span className="flex gap-1.5" aria-hidden>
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

function DisplayTypeField() {
  const radioId = useId()
  const { control } = useFormContext<VariantAttributeFormValues>()

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-sm font-medium">รูปแบบการแสดงในหน้าร้าน</legend>
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <RadioGroup
            value={field.value}
            onValueChange={(value) => field.onChange(value as VariantAttributeType.DisplayType)}
            className="grid gap-3 sm:grid-cols-2"
          >
            {DISPLAY_TYPE_OPTIONS.map((opt) => {
              const descId = `${radioId}-${opt.value}-desc`
              return (
                <label
                  key={opt.value}
                  className="relative flex cursor-pointer items-start gap-3 rounded-md border border-input p-4 shadow-xs outline-none has-data-checked:border-primary has-data-checked:bg-accent/40"
                >
                  <RadioGroupItem
                    value={opt.value}
                    aria-describedby={descId}
                    className="mt-0.5 size-5 [&_[data-slot=radio-group-indicator]>span]:size-2.5"
                  />
                  <div className="grid gap-1.5">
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
const CODE_LOCKED = "มีสินค้าใช้อยู่ เปลี่ยนรหัสไม่ได้"

type OptionRowProps = {
  index: number
  isCircle: boolean
  isFirst: boolean
  isLast: boolean
  inUse: boolean
  codeLocked: boolean
  canRemove: boolean
  onMoveUp: () => void
  onMoveDown: () => void
  onRemove: () => void
}

function OptionRow({
  index,
  isCircle,
  isFirst,
  isLast,
  inUse,
  codeLocked,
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
  const codeLockedId = useId()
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
                  onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                  className="h-9 pointer-coarse:h-11 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
                />
                <Input
                  value={field.value}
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
            aria-describedby={codeLocked ? codeLockedId : undefined}
            placeholder="รหัส เช่น 2LB"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            readOnly={codeLocked}
            className={CODE_INPUT}
            helperText={codeError?.message}
            error={!!codeError}
          />
          {codeLocked && (
            <p id={codeLockedId} className="mt-1 text-sm text-muted-foreground">
              {CODE_LOCKED}
            </p>
          )}
        </div>

        <div className="ml-auto flex max-w-full flex-wrap">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`เลื่อนตัวเลือกที่ ${no} ขึ้น`}
            disabled={isFirst}
            onClick={onMoveUp}
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`เลื่อนตัวเลือกที่ ${no} ลง`}
            disabled={isLast}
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
            disabled={inUse || !canRemove}
            onClick={onRemove}
          >
            <Trash />
          </Button>
        </div>
      </div>
    </li>
  )
}

type ConflictNoticeProps = {
  message: string
  isLoading: boolean
  onReload: () => void
}

function ConflictNotice({ message, isLoading, onReload }: ConflictNoticeProps) {
  const ref = useRef<HTMLDivElement>(null)

  // บนมือถือปุ่มบันทึกอยู่ล่างจอ ถ้าไม่ย้ายโฟกัสมาจะไม่เห็นว่าบันทึกไม่สำเร็จ
  useEffect(() => ref.current?.focus(), [])

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive bg-destructive-soft p-4 outline-none"
    >
      <div className="min-w-0 flex-1 basis-60 space-y-1 text-sm">
        <p className="font-semibold text-destructive">{message}</p>
        <p>สิ่งที่กรอกไว้ยังอยู่ แต่จะถูกแทนที่ถ้าโหลดข้อมูลล่าสุด</p>
      </div>
      <Button type="button" variant="outline" disabled={isLoading} onClick={onReload}>
        {isLoading ? "กำลังโหลด..." : "โหลดข้อมูลล่าสุด"}
      </Button>
    </div>
  )
}

export function VariantAttributeForm({ id }: { id?: string }) {
  const isEdit = !!id
  const formId = useId()
  const codeHintId = useId()
  const router = useRouter()
  const backToList = () => router.push(VARIANT_ATTRIBUTE.path.list)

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

  const { data, isFetching, refetch } = useQuery(variantAttributeQueries.detail(id))
  const { mutate, isPending, error: saveError, reset: clearSaveError } = useSaveVariantAttribute(id)

  // แก้ไขได้เมื่อโหลดข้อมูลเดิมแล้วเท่านั้น ไม่งั้นค่าเริ่มต้นของฟอร์มจะไปทับข้อมูลเดิม
  const isReady = !isEdit || !!data
  // รหัสซ้ำแสดงที่ช่องรหัส โหลดข้อมูลล่าสุดไม่ช่วยอะไร
  const hasConflict = isEdit && isConflictError(saveError) && !getFieldError(saveError, "code")
  const inUseOptions = data?.options.filter((o) => o.inUse) ?? []
  const inUseIds = new Set(inUseOptions.map((o) => o.id))
  const lockedCodeIds = new Set(inUseOptions.filter((o) => o.code).map((o) => o.id))
  const codeLocked = !!data?.inUse && !!data.code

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

  const onSubmit = (values: VariantAttributeFormValues) =>
    mutate(toPayload(values), {
      onSuccess: () => {
        toast.success("บันทึกข้อมูลสำเร็จ")
        backToList()
      },
      onError: (error) => {
        const codeError = isConflictError(error) && getFieldError(error, "code")
        if (codeError) {
          setError("code", { message: codeError }, { shouldFocus: true })
          return
        }
        if (!isEdit || !isConflictError(error)) toast.error(handleError(error))
      },
    })

  return (
    <FormProvider {...form}>
      <FormPage
        title={VARIANT_ATTRIBUTE.name}
        actions={
          <>
            <Button type="button" variant="outline" onClick={backToList}>
              <ArrowLeft />
              กลับ
            </Button>
            <Button
              type="submit"
              form={formId}
              disabled={!isReady || isPending || (isEdit && !isDirty)}
            >
              <Save />
              {isPending ? "กำลังบันทึก..." : "บันทึก"}
            </Button>
          </>
        }
      >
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
                  label="ชื่อคุณลักษณะ"
                  required
                  placeholder="เช่น สี, ไซส์, วัสดุ"
                  helperText={errors.name?.message}
                  error={!!errors.name}
                />
                <div>
                  <Input
                    {...register("code", { onChange: () => setValue("codeEdited", true) })}
                    label="รหัสคุณลักษณะ"
                    required
                    aria-describedby={codeHintId}
                    placeholder="เช่น SIZE"
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    readOnly={codeLocked}
                    className={CODE_INPUT}
                    helperText={errors.code?.message}
                    error={!!errors.code}
                  />
                  <p id={codeHintId} className="mt-1 text-sm text-muted-foreground">
                    {codeLocked
                      ? CODE_LOCKED
                      : "ใช้ A–Z 0–9 และ _ ไม่เกิน 20 ตัว เปลี่ยนไม่ได้เมื่อมีสินค้าใช้แล้ว"}
                  </p>
                </div>
                <DisplayTypeField />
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
                    isFirst={index === 0}
                    isLast={index === fields.length - 1}
                    inUse={!!field.id && inUseIds.has(field.id)}
                    codeLocked={!!field.id && lockedCodeIds.has(field.id)}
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
                disabled={fields.length >= MAX_OPTIONS}
                onClick={() => append(EMPTY_OPTION)}
              >
                <CirclePlus />
                เพิ่มตัวเลือก
              </Button>
            </CardBody>
          </form>
        )}
      </FormPage>
    </FormProvider>
  )
}
