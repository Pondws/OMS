import { DeleteDialog, type DeleteDialogProps } from "@/components/shared/delete-dialog"

import { removeSkusTitle } from "./product-sku"
import type { ProductAttribute, SkuRow } from "./product.schema"

type Props = {
  skus: SkuRow[]
  /** คุณลักษณะที่โหลดมา เพราะของที่ถูกเอาออกไม่อยู่ในฟอร์มแล้ว */
  attributes: ProductAttribute[]
  onConfirm: () => void
} & Pick<DeleteDialogProps, "open" | "onClose" | "getReturnFocus">

export function RemoveSkusDialog({
  open,
  skus,
  attributes,
  onConfirm,
  onClose,
  getReturnFocus,
}: Props) {
  const names = new Map(attributes.flatMap((a) => a.options.map((o) => [o.id, o.name] as const)))

  return (
    <DeleteDialog
      open={open}
      title={removeSkusTitle(skus)}
      description="SKU เหล่านี้จะหายจากสินค้าและหน้าสต็อก แต่ประวัติสต็อกยังอยู่ และนำรหัสเดิมไปใช้กับ SKU อื่นไม่ได้"
      isPending={false}
      deleteText="ลบ SKU และบันทึก"
      onDelete={onConfirm}
      onClose={onClose}
      getReturnFocus={getReturnFocus}
    >
      <ul className="max-h-60 divide-y overflow-y-auto rounded-md border text-sm">
        {skus.map((s) => (
          <li key={s.id} className="flex items-baseline justify-between gap-4 px-3 py-2">
            <span className="min-w-0 wrap-anywhere">
              <span className="font-mono">{s.sku}</span>
              {s.optionIds.length > 0 && (
                <span className="text-muted-foreground">
                  {" "}
                  {s.optionIds.map((id) => names.get(id) ?? "?").join(" / ")}
                </span>
              )}
            </span>
            <span className="shrink-0 tabular-nums">เหลือ {s.stock.toLocaleString()} ชิ้น</span>
          </li>
        ))}
      </ul>
    </DeleteDialog>
  )
}
