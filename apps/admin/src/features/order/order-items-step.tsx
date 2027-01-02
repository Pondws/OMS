"use client"

import { useRef, useState } from "react"
import { CakeSlice, ShoppingBasket } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { FieldMessage } from "@/components/shared/field-message"
import { TextareaField } from "@/components/shared/textarea-field"
import { Button } from "@/components/ui/button"

import { CustomCakeSheet } from "./custom-cake-sheet"
import { getEditButtonId, OrderFormItemCard } from "./order-form-item"
import { acceptPrice, addSku, getShortages, restoreItem, saveSet } from "./order-form.items"
import type { CustomCakeValues } from "./order-form.schema"
import {
  getCarriedPicks,
  getDefaultPicks,
  getUsableSet,
  isFixedSet,
  toSetItem,
  type SetPicks,
} from "./order-form.sets"
import { getOrderSummary } from "./order-form.summary"
import type { OrderStepProps } from "./order-form.types"
import type { CustomItem, OrderFormItem, SetItem } from "./order-form.values"
import { OrderSkuPicker } from "./order-sku-picker"
import { KITCHEN_HINT } from "./order.const"
import type { OrderType } from "./order.types"
import { SetChoiceSheet, type SetChoosing } from "./set-choice-sheet"

type Props = OrderStepProps & {
  createPreview: (file: File) => string
  showUndo: (message: string, onUndo: () => void) => void
}

export function OrderItemsStep({ form, values, saved, createPreview, showUndo }: Props) {
  const { register, setValue, getValues, clearErrors } = form
  const { errors } = form.formState
  const { items } = values
  const { lineTotals } = getOrderSummary(values)
  const [isCakeOpen, setIsCakeOpen] = useState(false)
  const [editing, setEditing] = useState<CustomItem>()
  const [isSetOpen, setIsSetOpen] = useState(false)
  const [choosing, setChoosing] = useState<SetChoosing & { item?: SetItem }>()
  const listRef = useRef<HTMLElement>(null)
  const pickerRef = useRef<HTMLElement>(null)
  const shortages = getShortages(items, saved?.available)

  const changeItems = (change: (items: OrderFormItem[]) => OrderFormItem[]) => {
    // ตำแหน่งของรายการเลื่อนได้ ข้อความเดิมจึงอาจไปอยู่ผิดรายการ กดถัดไปจะตรวจใหม่ทั้งหมด
    clearErrors("items")
    setValue("items", change(getValues("items")))
  }

  const openCake = (item?: CustomItem) => {
    setEditing(item)
    setIsCakeOpen(true)
  }

  const saveCake = (cake: CustomCakeValues) =>
    changeItems((current) =>
      editing
        ? current.map((item) => (item.key === editing.key ? { ...editing, ...cake } : item))
        : [...current, { type: "CUSTOM", key: crypto.randomUUID(), ...cake }],
    )

  const addSet = (set: OrderType.SellableSet) => {
    const picks = getDefaultPicks(set)
    if (isFixedSet(set)) {
      changeItems((current) => saveSet(current, toSetItem(set, picks)))
      return
    }
    setChoosing({ set, picks, isEditing: false })
    setIsSetOpen(true)
  }

  const editSet = (item: SetItem) => {
    const set = getUsableSet(item)
    if (!set) return
    setChoosing({
      set,
      item,
      picks: getCarriedPicks(set, item.components),
      previousPrice: item.refusal ? item.unitPrice : undefined,
      isEditing: true,
    })
    setIsSetOpen(true)
  }

  const savePicks = (picks: SetPicks) => {
    if (!choosing) return
    const { set, item } = choosing
    const chosen = toSetItem(set, picks)
    changeItems((current) =>
      saveSet(current, item ? { ...chosen, key: item.key, quantity: item.quantity } : chosen),
    )
  }

  const getSetReturnFocus = () => {
    if (!choosing?.item) return pickerRef.current?.querySelector("input") ?? null
    // แก้จนเหมือนอีกรายการจะรวมกัน ปุ่มของรายการเดิมจึงหายไปด้วย
    return document.getElementById(getEditButtonId(choosing.item.key)) ?? listRef.current
  }

  const removeItem = (removed: OrderFormItem, index: number) => {
    changeItems((current) => current.filter(({ key }) => key !== removed.key))
    showUndo(`ลบ "${removed.name}" แล้ว`, () =>
      changeItems((current) => restoreItem(current, removed, index)),
    )
  }

  return (
    // OrderFormItemCard วัดความกว้างจากกล่องนี้
    <div className="@container space-y-6">
      <section ref={pickerRef} aria-label="เพิ่มรายการ" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h5 className="text-sm font-medium">เพิ่มสินค้าหรือเซ็ต</h5>
          <Button variant="outline" onClick={() => openCake()}>
            <CakeSlice />
            เพิ่มเค้กสั่งทำ
          </Button>
        </div>
        <OrderSkuPicker
          onAddSku={(sku) => changeItems((current) => addSku(current, sku, saved?.skuItems))}
          onAddSet={addSet}
        />
      </section>

      <section
        ref={listRef}
        tabIndex={-1}
        aria-label="รายการในออเดอร์"
        className="space-y-3 border-t pt-4 outline-none"
      >
        <h5 className="text-sm font-medium">รายการในออเดอร์ ({items.length})</h5>
        <FieldMessage message={errors.items?.message ?? errors.items?.root?.message} />
        {items.length === 0 ? (
          <EmptyState icon={ShoppingBasket} title="ยังไม่มีรายการ" />
        ) : (
          <ul className="divide-y">
            {items.map((item, index) => (
              <OrderFormItemCard
                key={item.key}
                item={item}
                lineTotal={lineTotals[index]}
                shortages={shortages}
                quantityError={errors.items?.[index]?.quantity?.message}
                onQuantityChange={(quantity) =>
                  changeItems((current) =>
                    current.map((other) =>
                      other.key === item.key ? { ...other, quantity } : other,
                    ),
                  )
                }
                onAcceptPrice={() => changeItems((current) => acceptPrice(current, item.key))}
                onEdit={() => {
                  if (item.type === "CUSTOM") openCake(item)
                  if (item.type === "SET") editSet(item)
                }}
                onRemove={() => removeItem(item, index)}
              />
            ))}
          </ul>
        )}
      </section>

      <TextareaField
        {...register("instructions")}
        label="คำขอพิเศษ (ไม่บังคับ)"
        rows={2}
        maxLength={300}
        placeholder="เช่น ใส่เทียน 5 เล่ม"
        hint={KITCHEN_HINT}
        error={errors.instructions?.message}
      />

      <CustomCakeSheet
        open={isCakeOpen}
        item={editing}
        createPreview={createPreview}
        onClose={() => setIsCakeOpen(false)}
        onSave={saveCake}
      />
      <SetChoiceSheet
        open={isSetOpen}
        choosing={choosing}
        getReturnFocus={getSetReturnFocus}
        onClose={() => setIsSetOpen(false)}
        onSave={savePicks}
      />
    </div>
  )
}
