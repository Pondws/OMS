"use client"

import { useId } from "react"
import { Controller, useFieldArray, useFormContext } from "react-hook-form"

import { FieldMessage } from "@/components/shared/field-message"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { MAX_PICK, SET_LENGTH } from "./product-set.const"
import { getItemName } from "./product-set.display"
import { toOptionValues } from "./product-set.mapper"
import { getDefaults, getSingleDefault, toCount } from "./product-set.rules"
import type { ProductSetFormValues, SetGroupValues } from "./product-set.schema"
import { MoveButtons, SetOptionRow, SetSkuInfo } from "./set-option-row"
import { SetSkuPicker } from "./set-sku-picker"

const PICK_DIGITS = String(MAX_PICK).length

type Props = {
  index: number
  group: SetGroupValues
  canEdit: boolean
  /** ตัวเลือกของทั้งเซ็ตเต็มจำนวนแล้ว */
  isFull: boolean
  isFirst: boolean
  isLast: boolean
  onMove: (step: -1 | 1) => void
  onRemove: () => void
}

const useGroupErrors = (index: number) => {
  const { formState } = useFormContext<ProductSetFormValues>()
  const errors = formState.errors.groups?.[index]
  return { errors, optionsError: errors?.options?.root?.message ?? errors?.options?.message }
}

function FixedFields({ index, group, canEdit, isFirst, isLast, onMove, onRemove }: Props) {
  const { register, control } = useFormContext<ProductSetFormValues>()
  const { errors, optionsError } = useGroupErrors(index)
  const { append, remove } = useFieldArray({ control, name: `groups.${index}.options` })
  const option = group.options[0]
  const name = option ? getItemName(option) : `รายการที่ ${index + 1}`

  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1 space-y-1">
        {option ? (
          <div className="flex items-start gap-2">
            <SetSkuInfo option={option} error={errors?.options?.[0]?.skuId?.message} />
            {canEdit && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`เปลี่ยน ${name} เป็นสินค้าอื่น`}
                onClick={() => remove(0)}
              >
                เปลี่ยน
              </Button>
            )}
          </div>
        ) : (
          canEdit && (
            <SetSkuPicker
              label={`เลือกสินค้าของรายการที่ ${index + 1}`}
              usedIds={[]}
              onPick={(sku) => append(toOptionValues(sku), { shouldFocus: false })}
            />
          )
        )}
        <FieldMessage message={optionsError} />
      </div>
      <div className="w-20 shrink-0">
        <Input
          {...register(`groups.${index}.pickCount`)}
          numericOnly
          maxLength={PICK_DIGITS}
          aria-label={`จำนวนชิ้นของ ${name}`}
          readOnly={!canEdit}
          className="text-right tabular-nums"
          error={!!errors?.pickCount}
          helperText={errors?.pickCount?.message}
        />
      </div>
      <span className="pt-2 text-sm">ชิ้น</span>
      {canEdit && (
        <MoveButtons
          name={name}
          isFirst={isFirst}
          isLast={isLast}
          onMove={onMove}
          onRemove={onRemove}
        />
      )}
    </div>
  )
}

function RepeatFields({ index, group, canEdit }: Pick<Props, "index" | "group" | "canEdit">) {
  const { register, control } = useFormContext<ProductSetFormValues>()
  const { errors } = useGroupErrors(index)
  const limitHintId = useId()

  return (
    <div className="space-y-1">
      <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Controller
          control={control}
          name={`groups.${index}.canRepeat`}
          render={({ field }) => (
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={field.value}
                disabled={!canEdit}
                onChange={(event) => field.onChange(event.target.checked)}
              />
              เลือกแบบเดิมซ้ำได้
            </label>
          )}
        />
        {group.canRepeat && (
          <div className="flex items-center gap-2">
            <span>ไม่เกินแบบละ</span>
            <div className="w-20">
              <Input
                {...register(`groups.${index}.maxPerOption`)}
                numericOnly
                maxLength={PICK_DIGITS}
                aria-label={`จำนวนสูงสุดต่อแบบของกลุ่มที่ ${index + 1}`}
                aria-describedby={limitHintId}
                placeholder="ไม่จำกัด"
                readOnly={!canEdit}
                className="text-right tabular-nums"
                error={!!errors?.maxPerOption}
              />
            </div>
            <span id={limitHintId}>ชิ้น (เว้นว่าง = ไม่จำกัด)</span>
          </div>
        )}
      </div>
      <FieldMessage message={errors?.maxPerOption?.message} />
    </div>
  )
}

function ChoiceFields({ index, group, canEdit, isFull, isFirst, isLast, onMove, onRemove }: Props) {
  const { register, control, setValue } = useFormContext<ProductSetFormValues>()
  const { errors, optionsError } = useGroupErrors(index)
  // ค่าปริยายของ keyName คือ "id" ใช้ชื่ออื่นให้ต่างจาก id ของข้อมูล
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: `groups.${index}.options`,
    keyName: "key",
  })
  const radioName = useId()
  const pickCount = toCount(group.pickCount)
  const isSingle = pickCount === 1
  const selected = getSingleDefault(group)
  const defaultTotal = getDefaults(group).reduce((sum, quantity) => sum + quantity, 0)
  const title = group.name.trim() || `กลุ่มที่ ${index + 1}`

  const selectDefault = (next: number) =>
    group.options.forEach((_, option) =>
      setValue(`groups.${index}.options.${option}.defaultQuantity`, option === next ? "1" : "", {
        shouldDirty: true,
      }),
    )

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Input
            {...register(`groups.${index}.name`)}
            required
            label="ชื่อกลุ่ม"
            maxLength={SET_LENGTH.groupName}
            placeholder="เช่น เครื่องดื่ม"
            readOnly={!canEdit}
            error={!!errors?.name}
            helperText={errors?.name?.message}
          />
        </div>
        <div className="w-32 shrink-0">
          <Input
            {...register(`groups.${index}.pickCount`)}
            required
            numericOnly
            maxLength={PICK_DIGITS}
            label="เลือกกี่ชิ้น"
            readOnly={!canEdit}
            className="text-right tabular-nums"
            error={!!errors?.pickCount}
            helperText={errors?.pickCount?.message}
          />
        </div>
        {canEdit && (
          <div className="pt-6">
            <MoveButtons
              name={title}
              isFirst={isFirst}
              isLast={isLast}
              onMove={onMove}
              onRemove={onRemove}
            />
          </div>
        )}
      </div>

      {pickCount > 1 && <RepeatFields index={index} group={group} canEdit={canEdit} />}

      <div>
        {fields.length > 0 && (
          <div
            aria-hidden
            className="flex items-end gap-3 border-b pb-2 text-xs text-muted-foreground-strong"
          >
            <span className="flex-1">ตัวเลือก {fields.length.toLocaleString()} รายการ</span>
            <span className="w-24 text-right">บวกต่อชิ้น (บาท)</span>
            <span className="w-20 text-center">{isSingle ? "ตัวเริ่มต้น" : "จำนวนเริ่มต้น"}</span>
            {canEdit && <span className="w-27" />}
          </div>
        )}
        <ol aria-label={`ตัวเลือกของ ${title}`} className="divide-y">
          {fields.map((field, option) => {
            const name = getItemName(field)
            const error = errors?.options?.[option]?.defaultQuantity
            return (
              <SetOptionRow
                key={field.key}
                groupIndex={index}
                index={option}
                option={field}
                canEdit={canEdit}
                isFirst={option === 0}
                isLast={option === fields.length - 1}
                onMove={(step) => move(option, option + step)}
                onRemove={() => remove(option)}
                defaultField={
                  isSingle ? (
                    <label className="flex size-9 items-center justify-center">
                      <input
                        type="radio"
                        name={radioName}
                        aria-label={`ให้ ${name} เป็นตัวเริ่มต้น`}
                        className="size-4 accent-primary"
                        checked={selected === option}
                        disabled={!canEdit}
                        onChange={() => selectDefault(option)}
                      />
                    </label>
                  ) : (
                    <Input
                      {...register(`groups.${index}.options.${option}.defaultQuantity`)}
                      numericOnly
                      maxLength={PICK_DIGITS}
                      aria-label={`จำนวนเริ่มต้นของ ${name}`}
                      placeholder="0"
                      readOnly={!canEdit}
                      className="text-right tabular-nums"
                      error={!!error}
                      helperText={error?.message}
                    />
                  )
                }
              />
            )
          })}
        </ol>

        {fields.length > 0 && isSingle && (
          <label className="inline-flex items-center gap-2 py-2 text-sm">
            <input
              type="radio"
              name={radioName}
              className="size-4 accent-primary"
              checked={selected === -1}
              disabled={!canEdit}
              onChange={() => selectDefault(-1)}
            />
            ไม่ตั้งตัวเริ่มต้น พนักงานเลือกเองทุกครั้ง
          </label>
        )}
        {fields.length > 0 && pickCount > 1 && (
          <p className="py-2 text-sm text-muted-foreground-strong">
            {defaultTotal > 0
              ? `ตั้งจำนวนเริ่มต้นแล้ว ${defaultTotal.toLocaleString()} จาก ${pickCount.toLocaleString()} ชิ้น`
              : "ไม่ตั้งจำนวนเริ่มต้น พนักงานเลือกเองทุกครั้ง"}
          </p>
        )}
      </div>

      {canEdit && !isFull && (
        <SetSkuPicker
          label={`เพิ่มตัวเลือกของ ${title}`}
          usedIds={group.options.map(({ skuId }) => skuId)}
          onPick={(sku) => append(toOptionValues(sku), { shouldFocus: false })}
        />
      )}
      <FieldMessage message={optionsError} />
    </div>
  )
}

export function SetGroupFields(props: Props) {
  return props.group.kind === "FIXED" ? <FixedFields {...props} /> : <ChoiceFields {...props} />
}
