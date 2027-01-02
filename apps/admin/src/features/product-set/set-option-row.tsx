"use client"

import type { ReactNode } from "react"
import { ArrowDown, ArrowUp, CircleAlert, Trash } from "lucide-react"
import { useFormContext } from "react-hook-form"

import { FieldMessage } from "@/components/shared/field-message"
import { Thumbnail } from "@/components/shared/thumbnail"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatBaht } from "@/lib/format-money"

import { getItemName } from "./product-set.display"
import type { ProductSetFormValues, SetOptionValues } from "./product-set.schema"

const UNAVAILABLE_TEXT = {
  INACTIVE: "ปิดขายอยู่ เลือกไม่ได้จนกว่าจะเปิดขาย",
  DELETED: "ถูกลบแล้ว ต้องเอาออกก่อนบันทึก",
}

/** สินค้าในกลุ่ม พร้อมราคาแยกชิ้น ที่เหลือขาย และเหตุผลที่เลือกไม่ได้ */
export function SetSkuInfo({ option, error }: { option: SetOptionValues; error?: string }) {
  const remaining = Math.max(0, option.stock - option.reserved)
  const { unavailableReason } = option

  return (
    <div className="flex min-w-0 flex-1 items-start gap-3 text-sm">
      <Thumbnail url={option.coverUrl} />
      <div className="min-w-0 wrap-anywhere">
        <p className="font-medium">{getItemName(option)}</p>
        <p className="text-muted-foreground-strong">
          <span className="font-mono text-xs">{option.sku}</span> · {formatBaht(option.price)} ·{" "}
          {remaining > 0 ? (
            `เหลือ ${remaining.toLocaleString()}`
          ) : (
            <span className="text-warning">ไม่เหลือ</span>
          )}
        </p>
        {unavailableReason && !error && (
          <p className="flex items-start gap-1 text-warning">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {UNAVAILABLE_TEXT[unavailableReason]}
          </p>
        )}
        <FieldMessage message={error} />
      </div>
    </div>
  )
}

type MoveButtonsProps = {
  name: string
  isFirst: boolean
  isLast: boolean
  onMove: (step: -1 | 1) => void
  onRemove: () => void
}

export function MoveButtons({ name, isFirst, isLast, onMove, onRemove }: MoveButtonsProps) {
  return (
    <div className="flex shrink-0">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`เลื่อน ${name} ขึ้น`}
        disabled={isFirst}
        onClick={() => onMove(-1)}
      >
        <ArrowUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`เลื่อน ${name} ลง`}
        disabled={isLast}
        onClick={() => onMove(1)}
      >
        <ArrowDown />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="text-destructive hover:text-destructive"
        aria-label={`เอา ${name} ออก`}
        onClick={onRemove}
      >
        <Trash />
      </Button>
    </div>
  )
}

type Props = {
  groupIndex: number
  index: number
  option: SetOptionValues
  canEdit: boolean
  /** ช่องจำนวนเริ่มต้น หรือปุ่มเลือกตัวเริ่มต้นเมื่อเลือกได้ 1 ชิ้น */
  defaultField: ReactNode
  isFirst: boolean
  isLast: boolean
  onMove: (step: -1 | 1) => void
  onRemove: () => void
}

export function SetOptionRow({
  groupIndex,
  index,
  option,
  canEdit,
  defaultField,
  isFirst,
  isLast,
  onMove,
  onRemove,
}: Props) {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProductSetFormValues>()
  const error = errors.groups?.[groupIndex]?.options?.[index]
  const name = getItemName(option)

  return (
    <li className="flex items-start gap-3 py-3">
      <SetSkuInfo option={option} error={error?.skuId?.message} />
      <div className="w-24 shrink-0">
        <Input
          {...register(`groups.${groupIndex}.options.${index}.extraPrice`)}
          moneyOnly
          aria-label={`ราคาที่บวกต่อชิ้นของ ${name}`}
          placeholder="0"
          readOnly={!canEdit}
          className="text-right tabular-nums"
          error={!!error?.extraPrice}
          helperText={error?.extraPrice?.message}
        />
      </div>
      <div className="flex w-20 shrink-0 flex-col items-center">{defaultField}</div>
      {canEdit && (
        <MoveButtons
          name={name}
          isFirst={isFirst}
          isLast={isLast}
          onMove={onMove}
          onRemove={onRemove}
        />
      )}
    </li>
  )
}
