import type { ModuleConfig } from "@/lib/define-module"
import type { Status } from "@/types/status-type"

type Item = {
  name: string
  status: Status
  productCount: number
  /** จำนวนหมวดย่อย มีเฉพาะหมวดหมู่ */
  childCount?: number
}

/** `canDetach` = ลบได้แม้มีสินค้าใช้อยู่ โดยรายการจะหลุดจากสินค้า */
export function getDeleteDialogText(config: ModuleConfig, item: Item, canDetach: boolean) {
  const count = item.productCount.toLocaleString()

  if (item.childCount) {
    const hint =
      item.status === "ACTIVE"
        ? " ถ้าปิดใช้งานแทน จะเลือกหมวดนี้และหมวดย่อยให้สินค้าใหม่ไม่ได้ ส่วนสินค้าเดิมไม่เปลี่ยน"
        : ""
    return {
      title: `ลบ "${item.name}" ไม่ได้`,
      description: `ต้องย้ายหรือลบหมวดย่อยก่อน ตอนนี้มี ${item.childCount.toLocaleString()} หมวด${hint}`,
      deleteText: undefined,
    }
  }

  if (item.productCount === 0) {
    return {
      title: `ลบ "${item.name}" หรือไม่`,
      description: "ลบแล้วกู้คืนไม่ได้",
      deleteText: config.text("delete"),
    }
  }

  const hint = item.status === "ACTIVE" ? " ถ้าปิดใช้งานแทน สินค้าเดิมจะไม่เปลี่ยน แต่เลือกให้สินค้าใหม่ไม่ได้" : ""

  if (canDetach) {
    return {
      title: `ลบ "${item.name}" หรือไม่`,
      description: `${config.name}นี้จะหลุดจากสินค้า ${count} ชิ้น และกู้คืนไม่ได้${hint}`,
      deleteText: `ลบจาก ${count} สินค้า`,
    }
  }

  return {
    title: `ลบ "${item.name}" ไม่ได้`,
    description: `มีสินค้า ${count} ชิ้นใช้${config.name}นี้อยู่${hint}`,
    deleteText: undefined,
  }
}
