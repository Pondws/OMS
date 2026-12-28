"use client"

import { useId } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { handleError } from "@/lib/handle-error"
import { cn } from "@/lib/utils"

import { inventoryApi } from "./inventory.api"
import { INVENTORY, MAX_ADJUST_QUANTITY } from "./inventory.const"
import { InventoryType } from "./inventory.types"

const TYPES = [
  { value: "RESTOCK", label: "รับเข้า", hint: "เพิ่มตามจำนวนที่รับ", quantityLabel: "จำนวนที่รับเข้า" },
  {
    value: "DAMAGED",
    label: "เสียหาย / สูญหาย",
    hint: "ลดตามจำนวนที่เสีย",
    quantityLabel: "จำนวนที่เสียหาย / สูญหาย",
  },
  {
    value: "COUNT",
    label: "ปรับตามที่นับได้",
    hint: "กรอกจำนวนที่นับได้จริง",
    quantityLabel: "จำนวนที่นับได้จริง",
  },
] as const satisfies readonly {
  value: InventoryType.AdjustType
  label: string
  hint: string
  quantityLabel: string
}[]

type FormValues = {
  type: InventoryType.AdjustType
  quantity: string
  note: string
}

const defaultValues: FormValues = {
  type: "RESTOCK",
  quantity: "",
  note: "",
}

const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

/**
 * คำนวณจำนวนที่เปลี่ยนแบบเดียวกับ backend ไว้แสดงก่อนบันทึก
 * (ตอนบันทึก backend คำนวณใหม่จากสต็อกล่าสุดเสมอ)
 */
function checkQuantity(type: InventoryType.AdjustType, text: string, stock: number) {
  if (text === "") {
    const message =
      type === "COUNT" ? `ระบบมี ${stock} ชิ้น กรอกจำนวนที่นับได้จริง ระบบจะคำนวณส่วนต่างให้` : null
    return { delta: null, message, isError: false }
  }

  const quantity = Number(text)
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { delta: null, message: "กรอกเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป", isError: true }
  }

  if (quantity > MAX_ADJUST_QUANTITY) {
    const max = MAX_ADJUST_QUANTITY.toLocaleString("th-TH")
    return { delta: null, message: `กรอกได้ไม่เกิน ${max}`, isError: true }
  }

  if (type === "RESTOCK") {
    if (quantity === 0) return { delta: null, message: "จำนวนต้องมากกว่า 0", isError: true }
    return { delta: quantity, message: null, isError: false }
  }

  if (type === "DAMAGED") {
    if (quantity === 0) return { delta: null, message: "จำนวนต้องมากกว่า 0", isError: true }
    if (quantity > stock)
      return { delta: null, message: `สต็อกมีแค่ ${stock} ชิ้น ลดได้ไม่เกินนี้`, isError: true }
    return { delta: -quantity, message: null, isError: false }
  }

  const delta = quantity - stock
  if (delta === 0) return { delta: null, message: "ตรงกับระบบอยู่แล้ว ไม่ต้องปรับ", isError: false }
  return { delta, message: `ส่วนต่างจากระบบ ${signed(delta)} ชิ้น`, isError: false }
}

type Props = {
  skuId: string
  stock: number
}

export function InventoryAdjustForm({ skuId, stock }: Props) {
  const noteId = useId()
  const queryClient = useQueryClient()

  const { control, register, handleSubmit, reset } = useForm<FormValues>({ defaultValues })
  const type = useWatch({ control, name: "type" })
  const quantityText = useWatch({ control, name: "quantity" })

  const { delta, message, isError } = checkQuantity(type, quantityText.trim(), stock)
  const quantityLabel = TYPES.find((t) => t.value === type)!.quantityLabel

  const { mutate, isPending } = useMutation({
    mutationFn: inventoryApi.adjust,
    onSuccess: (result) => {
      toast.success(`บันทึกแล้ว: สต็อก ${stock} → ${result.stock}`)
      reset({ ...defaultValues, type })
      queryClient.invalidateQueries({ queryKey: INVENTORY.queryKey.all })
    },
    onError: (error) => toast.error(handleError(error)),
  })

  const onSubmit = handleSubmit((values) => {
    if (delta === null) return
    mutate({
      skuId,
      type: values.type,
      quantity: Number(values.quantity),
      note: values.note.trim() || undefined,
    })
  })

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <fieldset className="grid gap-2 sm:grid-cols-3" disabled={isPending}>
        <legend className="mb-2 text-sm font-medium">ประเภทการปรับ</legend>
        {TYPES.map((t) => (
          <label
            key={t.value}
            className={cn(
              "flex cursor-pointer flex-col gap-0.5 rounded-md border p-3 transition-colors",
              "has-focus-visible:ring-2 has-focus-visible:ring-ring",
              type === t.value ? "border-primary ring-1 ring-primary" : "hover:bg-muted",
            )}
          >
            <input type="radio" value={t.value} className="sr-only" {...register("type")} />
            <span className="text-sm font-medium">{t.label}</span>
            <span className="text-xs text-muted-foreground">{t.hint}</span>
          </label>
        ))}
      </fieldset>

      <Input
        {...register("quantity")}
        label={quantityLabel}
        numericOnly
        maxLength={String(MAX_ADJUST_QUANTITY).length}
        placeholder="0"
        disabled={isPending}
        error={isError}
        helperText={message ?? undefined}
      />

      <div className="flex flex-col gap-2">
        <Textarea
          id={noteId}
          label="หมายเหตุ"
          rows={2}
          maxLength={500}
          placeholder="เช่น รับของล็อต 8 ธ.ค. จาก supplier A"
          disabled={isPending}
          {...register("note")}
        />
      </div>

      <div
        className="flex items-center justify-between rounded-md border border-dashed px-3 py-2 text-sm"
        aria-live="polite"
      >
        <span className="text-muted-foreground">สต็อกหลังปรับ</span>
        <span className="font-semibold tabular-nums">
          {delta === null ? (
            <span className="text-muted-foreground">{stock}</span>
          ) : (
            <>
              {stock} → {stock + delta}{" "}
              <span className={delta > 0 ? "text-success" : "text-error"}>({signed(delta)})</span>
            </>
          )}
        </span>
      </div>

      <div className="flex justify-end">
        <Button type="submit" className="w-full" disabled={delta === null || isPending}>
          {isPending ? "กำลังบันทึก..." : "บันทึก"}
        </Button>
      </div>
    </form>
  )
}
