type Props = {
  from: number
  to: number
  /** บันทึกครั้งก่อนไม่ได้รับคำตอบ ยอดที่เปลี่ยนจึงอาจมาจากผู้ใช้เอง */
  mayBeOwnSave: boolean
}

/** ต้องแสดงไว้ตลอด เพราะโปรแกรมอ่านหน้าจออ่านเฉพาะข้อความที่เพิ่มในกล่องที่มีอยู่แล้ว */
export function StockChangeNotice({ from, to, mayBeOwnSave }: Props) {
  return (
    <div role="status">
      {from !== to && (
        <div className="mb-4 rounded-md border border-warning bg-warning-soft p-3 text-sm">
          <p className="font-semibold text-warning">
            สต็อกเปลี่ยนจาก {from} เป็น {to} ชิ้น
          </p>
          <p>
            {mayBeOwnSave
              ? "อาจเป็นการบันทึกครั้งก่อนของคุณที่ไม่ได้รับคำตอบ ตรวจประวัติก่อนบันทึกอีกครั้ง"
              : "ยอดหลังปรับด้านล่างคิดจากยอดใหม่แล้ว"}
          </p>
        </div>
      )}
    </div>
  )
}
