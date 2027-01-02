"use client"

import { useId, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { useSheetGuard } from "@/components/shared/side-sheet"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { handleError, isResultUnknown } from "@/lib/handle-error"
import { multilineTextSchema } from "@/lib/text-schema"
import { cn } from "@/lib/utils"

import { adjustedMessage, checkQuantity, signed } from "./check-quantity"
import { MAX_STOCK_QUANTITY } from "./inventory.const"
import { useAdjustInventory } from "./inventory.queries"
import { InventoryType } from "./inventory.types"
import { seeFirstLoad } from "./stock-change"
import { StockChangeNotice } from "./stock-change-notice"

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

// ต้องตรงกับ inventory.schema.ts ของ API
const MAX_NOTE_LENGTH = 500
const noteSchema = multilineTextSchema().max(
  MAX_NOTE_LENGTH,
  `หมายเหตุยาวได้ไม่เกิน ${MAX_NOTE_LENGTH} ตัวอักษร`,
)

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

type Props = {
  skuId: string
  stock: number
  /** false = `stock` ยังเป็นยอดใน cache จากก่อนเปิดแผง */
  isLoaded: boolean
  /** false = เพิ่งเสียสิทธิ์ระหว่างกรอก */
  canAdjust: boolean
}

export function InventoryAdjustForm({ skuId, stock: latestStock, isLoaded, canAdjust }: Props) {
  const noteId = useId()
  const { mutate, isPending } = useAdjustInventory()
  // สต็อกใหม่โหลดเสร็จก่อนฟอร์มถูกล้าง จึงใช้ค่าตอนกดบันทึก ไม่งั้นยอดหลังปรับจะถูกคิดซ้ำ
  const [submittedStock, setSubmittedStock] = useState(latestStock)
  const [seen, setSeen] = useState({ stock: latestStock, isLoaded })
  const [isLastSaveUnknown, setIsLastSaveUnknown] = useState(false)
  const isLocked = isPending || !canAdjust
  const stock = isPending ? submittedStock : latestStock

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, dirtyFields },
  } = useForm<FormValues>({ defaultValues })
  // เปลี่ยนแค่ประเภทยังไม่มีอะไรให้เสีย
  const hasTyped = !!(dirtyFields.quantity || dirtyFields.note)
  useSheetGuard({ isDirty: hasTyped, isBusy: isPending })

  const nextSeen = seeFirstLoad(seen, latestStock, { isLoaded, hasTyped })
  if (nextSeen !== seen) setSeen(nextSeen)

  const type = useWatch({ control, name: "type" })
  const quantityText = useWatch({ control, name: "quantity" })

  const { delta, message, isError } = checkQuantity(type, quantityText.trim(), stock)
  const quantityLabel = TYPES.find((t) => t.value === type)!.quantityLabel

  const onSubmit = handleSubmit((values) => {
    if (delta === null || !canAdjust) return
    setSubmittedStock(stock)
    mutate(
      {
        skuId,
        type: values.type,
        quantity: Number(values.quantity),
        note: noteSchema.parse(values.note) || undefined,
      },
      {
        onSuccess: (result) => {
          toast.success(adjustedMessage(result))
          reset({ ...defaultValues, type: values.type })
          setSeen({ stock: result.stock, isLoaded: true })
          setIsLastSaveUnknown(false)
        },
        onError: (error) => {
          toast.error(handleError(error))
          if (isResultUnknown(error)) setIsLastSaveUnknown(true)
        },
      },
    )
  })

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-4" noValidate>
      {!canAdjust && <ViewOnlyNotice hasUnsaved={isDirty} />}

      <fieldset className="grid gap-2 sm:grid-cols-3" disabled={isLocked}>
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
        maxLength={String(MAX_STOCK_QUANTITY).length}
        placeholder="0"
        disabled={isLocked}
        error={isError}
        helperText={message ?? undefined}
      />

      <div className="flex flex-col gap-1">
        <Textarea
          id={noteId}
          label="หมายเหตุ"
          rows={2}
          maxLength={MAX_NOTE_LENGTH}
          placeholder="เช่น รับของล็อต 8 ธ.ค. จาก supplier A"
          disabled={isLocked}
          aria-invalid={!!errors.note}
          {...register("note", {
            validate: (note) => noteSchema.safeParse(note).error?.issues[0].message ?? true,
          })}
        />
        {errors.note && <p className="text-xs text-destructive">{errors.note.message}</p>}
      </div>

      <div>
        <StockChangeNotice from={seen.stock} to={stock} mayBeOwnSave={isLastSaveUnknown} />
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
      </div>

      <div className="max-md:sticky max-md:-bottom-5 max-md:-mx-5 max-md:mt-auto max-md:-mb-5 max-md:border-t max-md:bg-popover max-md:p-4">
        <Button type="submit" className="w-full" disabled={delta === null || isLocked}>
          {isPending ? "กำลังบันทึก..." : "บันทึก"}
        </Button>
      </div>
    </form>
  )
}
