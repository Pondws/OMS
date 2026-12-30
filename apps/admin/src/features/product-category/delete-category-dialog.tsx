"use client"

import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { toast } from "sonner"

import { Autocomplete, type AutocompleteOption } from "@/components/shared/autocomplete"
import { DeleteDialog, type DeleteDialogProps } from "@/components/shared/delete-dialog"
import { getFieldError } from "@/lib/handle-error"

import { productCategoryApi } from "./product-category.api"
import { getMoveAndDeleteText } from "./product-category.delete-text"
import type { useDeleteProductCategory } from "./product-category.queries"
import type { ProductCategoryType } from "./product-category.types"

type Props = {
  item: Pick<ProductCategoryType.ListItem, "id" | "name" | "status" | "productCount"> & {
    childCount?: number
  }
  dialogProps: DeleteDialogProps
  remove: ReturnType<typeof useDeleteProductCategory>
}

const loadTargets = (search: string) => productCategoryApi.getOptions({ search })

/** กล่องลบที่ให้เลือกหมวดปลายทางของสินค้าก่อน เมื่อหมวดยังมีสินค้า */
export function DeleteCategoryDialog({ item, dialogProps, remove }: Props) {
  const { open } = dialogProps
  const fieldRef = useRef<HTMLDivElement>(null)
  const [target, setTarget] = useState<AutocompleteOption | null>(null)
  // ระหว่างพิมพ์ ข้อความในช่องไม่ตรงกับหมวดที่เลือกไว้ จึงต้องยังลบไม่ได้
  const [isTyping, setIsTyping] = useState(false)
  // จำไว้ เพราะ error หายทันทีที่ลบอีกครั้ง แต่ช่องเลือกต้องยังอยู่
  const [mustMove, setMustMove] = useState(false)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    // ล้างตอนเปิด ไม่ใช่ตอนปิด ไม่งั้นข้อความในกล่องเปลี่ยนระหว่างที่กำลังเลื่อนปิด
    if (open) {
      setTarget(null)
      setIsTyping(false)
      setMustMove(false)
    }
  }

  // API ระบุช่องนี้เฉพาะเมื่อติดที่สินค้าหรือปลายทาง ไม่ใช่เมื่อติดหมวดย่อย
  const isBlocked = open && !!getFieldError(remove.error, "moveTo")
  if (isBlocked && !mustMove) setMustMove(true)

  useEffect(() => {
    // ปุ่มลบที่เพิ่งกดถูกปิดเพราะยังไม่ได้เลือกหมวด โฟกัสจึงหลุด
    if (mustMove) fieldRef.current?.querySelector("input")?.focus()
  }, [mustMove])

  const needsTarget = !item.childCount && (item.productCount > 0 || mustMove || !!target)
  if (!needsTarget) return <DeleteDialog {...dialogProps} />

  const selectTarget = (option: AutocompleteOption | null) => {
    setTarget(option)
    setIsTyping(false)
  }

  const moveAndDelete = () => {
    if (!target || dialogProps.deleteDisabled) return
    remove.mutate(
      { id: item.id, detach: false, moveTo: target.value },
      {
        onSuccess: () => {
          toast.success(`ย้ายสินค้าไป "${target.label}" และลบ "${item.name}" แล้ว`)
          dialogProps.onClose()
        },
      },
    )
  }

  const handleEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return
    setIsTyping(false)
    if (fieldRef.current?.querySelector('[aria-expanded="true"]')) return
    // ปล่อยไว้ Autocomplete จะล้างข้อความแต่ไม่ล้างค่า ช่องดูว่างทั้งที่ปุ่มยังย้ายไปหมวดเดิมได้
    event.stopPropagation()
    if (!dialogProps.isPending) dialogProps.onClose()
  }

  const chosen = isTyping ? null : target
  const { targetText, ...text } = getMoveAndDeleteText(item, chosen?.label)

  return (
    <DeleteDialog
      {...dialogProps}
      {...text}
      deleteDisabled={!chosen || dialogProps.deleteDisabled}
      onDelete={moveAndDelete}
    >
      <div
        ref={fieldRef}
        className="min-w-0"
        onKeyDownCapture={handleEscape}
        onInput={() => setIsTyping(true)}
        onBlur={() => {
          if (isTyping) selectTarget(null)
        }}
      >
        <Autocomplete
          label="ย้ายสินค้าไปหมวด"
          placeholder="เลือกหมวดปลายทาง"
          emptyText="ไม่พบหมวดที่เปิดใช้งาน"
          options={loadTargets}
          exclude={[item.id]}
          value={target}
          onChange={selectTarget}
          disabled={dialogProps.isPending}
        />
        <p aria-live="polite" className="mt-2 text-sm font-medium wrap-anywhere empty:hidden">
          {targetText}
        </p>
      </div>
    </DeleteDialog>
  )
}
