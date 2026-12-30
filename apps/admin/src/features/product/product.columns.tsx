import type { ColumnDef } from "@tanstack/react-table"
import {
  Controller,
  type Control,
  type FieldArrayWithId,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form"

import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { NewTabLink } from "@/components/shared/new-tab-link"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { INVENTORY } from "@/features/inventory"

import { MAX_SKU_LENGTH } from "./product.const"
import {
  MAX_START_STOCK,
  MAX_WEIGHT_GRAMS,
  type ProductAttribute,
  type ProductFormValues,
} from "./product.schema"

export type SkuField = FieldArrayWithId<ProductFormValues, "skus", "key">

type SkuColumnsParams = {
  control: Control<ProductFormValues>
  register: UseFormRegister<ProductFormValues>
  errors: FieldErrors<ProductFormValues>
  attributes: ProductAttribute[]
  /** สต็อกล่าสุดของ SKU เดิม เพราะค่าในฟอร์มเก่าได้ถ้าเพิ่งปรับสต็อกในอีกแท็บ */
  stockOf: Map<string, number>
  disabled?: boolean
  canEdit: boolean
  canAdjustStock: boolean
  onSkuChange: (index: number, sku: string) => void
}

export function skuColumns({
  control,
  register,
  errors,
  attributes,
  stockOf,
  disabled,
  canEdit,
  canAdjustStock,
  onSkuChange,
}: SkuColumnsParams): ColumnDef<DataTableFeatures, SkuField>[] {
  // id ของค่าตัวเลือก → ชื่อ ใช้แสดงคอลัมน์ตัวเลือก
  const names = new Map(attributes.flatMap((o) => o.options.map((v) => [v.id, v.name] as const)))

  const error = (message?: string) =>
    message ? <p className="mt-1 text-xs text-destructive">{message}</p> : null

  return [
    {
      id: "status",
      header: "ขาย",
      cell: ({ row }) => (
        <Controller
          control={control}
          name={`skus.${row.index}.status`}
          render={({ field }) => (
            <Switch
              checked={field.value === "ACTIVE"}
              onCheckedChange={(checked) => field.onChange(checked ? "ACTIVE" : "INACTIVE")}
              disabled={disabled || !canEdit}
              aria-label={`เปิดขาย ${row.original.sku || `แถว ${row.index + 1}`}`}
            />
          )}
        />
      ),
    },
    {
      id: "options",
      header: "ตัวเลือก",
      cell: ({ row }) => (
        <div className="min-w-24">
          <span className="whitespace-nowrap">
            {row.original.optionIds.map((id) => names.get(id) ?? "?").join(" / ") || "—"}
          </span>
          {error(errors.skus?.[row.index]?.optionIds?.message)}
        </div>
      ),
    },
    {
      id: "sku",
      header: "รหัส SKU",
      cell: ({ row }) => (
        <div>
          <Input
            className="w-40 font-mono"
            disabled={disabled}
            readOnly={!canEdit}
            aria-label={`รหัส SKU แถว ${row.index + 1}`}
            maxLength={MAX_SKU_LENGTH}
            aria-invalid={!!errors.skus?.[row.index]?.sku}
            {...register(`skus.${row.index}.sku`, {
              onChange: (e) => onSkuChange(row.index, e.target.value),
            })}
          />
          {error(errors.skus?.[row.index]?.sku?.message)}
        </div>
      ),
    },
    {
      id: "price",
      header: "ราคา (฿)",
      cell: ({ row }) => (
        <div>
          <Input
            moneyOnly
            placeholder="0.00"
            className="w-28 text-right tabular-nums"
            disabled={disabled}
            readOnly={!canEdit}
            aria-label={`ราคา แถว ${row.index + 1}`}
            aria-invalid={!!errors.skus?.[row.index]?.price}
            {...register(`skus.${row.index}.price`)}
          />
          {error(errors.skus?.[row.index]?.price?.message)}
        </div>
      ),
    },
    {
      id: "compareAtPrice",
      header: "ราคาก่อนลด (฿)",
      cell: ({ row }) => (
        <div>
          <Input
            moneyOnly
            placeholder="ไม่บังคับ"
            className="w-28 text-right tabular-nums"
            disabled={disabled}
            readOnly={!canEdit}
            aria-label={`ราคาก่อนลด แถว ${row.index + 1}`}
            aria-invalid={!!errors.skus?.[row.index]?.compareAtPrice}
            {...register(`skus.${row.index}.compareAtPrice`)}
          />
          {error(errors.skus?.[row.index]?.compareAtPrice?.message)}
        </div>
      ),
    },
    {
      id: "stock",
      header: "สต็อก",
      cell: ({ row }) => {
        const { id, stock } = row.original
        if (id) {
          return (
            <div className="flex w-24 flex-col items-end gap-0.5">
              <span className="tabular-nums">{(stockOf.get(id) ?? stock).toLocaleString()}</span>
              <NewTabLink href={INVENTORY.path()}>
                {canAdjustStock ? "ปรับสต็อก" : "ดูสต็อก"}
              </NewTabLink>
            </div>
          )
        }
        return (
          <div>
            <Input
              numericOnly
              maxLength={String(MAX_START_STOCK).length}
              className="w-24 text-right tabular-nums"
              disabled={disabled}
              readOnly={!canEdit}
              aria-label={`สต็อกเริ่มต้น แถว ${row.index + 1}`}
              aria-invalid={!!errors.skus?.[row.index]?.stock}
              {...register(`skus.${row.index}.stock`, { valueAsNumber: true })}
            />
            {error(errors.skus?.[row.index]?.stock?.message)}
          </div>
        )
      },
    },
    {
      id: "weightGrams",
      header: "น้ำหนัก (g)",
      cell: ({ row }) => (
        <div>
          <Input
            numericOnly
            maxLength={String(MAX_WEIGHT_GRAMS).length}
            placeholder="ไม่บังคับ"
            className="w-24 text-right tabular-nums"
            disabled={disabled}
            readOnly={!canEdit}
            aria-label={`น้ำหนัก แถว ${row.index + 1}`}
            aria-invalid={!!errors.skus?.[row.index]?.weightGrams}
            {...register(`skus.${row.index}.weightGrams`, {
              setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
            })}
          />
          {error(errors.skus?.[row.index]?.weightGrams?.message)}
        </div>
      ),
    },
  ]
}
