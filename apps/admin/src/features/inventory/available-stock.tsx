import { InventoryType } from "./inventory.types"

/** สต็อกหักยอดจอง รับออเดอร์เกินสต็อกได้ จึงอาจขาดโดยยังไม่มีอะไรผิด */
export function AvailableStock({
  stock,
  reserved,
}: Pick<InventoryType.Item, "stock" | "reserved">) {
  const available = stock - reserved
  return (
    <>
      {Math.max(0, available).toLocaleString()}
      {available < 0 && (
        <span className="ml-1 text-xs whitespace-nowrap text-warning">
          ขาด {(-available).toLocaleString()}
        </span>
      )}
    </>
  )
}
