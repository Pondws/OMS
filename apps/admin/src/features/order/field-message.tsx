/** ข้อความใต้ตัวเลือกที่ไม่ใช่ช่องกรอก รับโฟกัสได้เพื่อให้พามาถึงเมื่อกดถัดไปแล้วยังไม่ครบ */
export function FieldMessage({ message }: { message: string | undefined }) {
  if (!message) return null
  return (
    <p
      data-invalid="true"
      tabIndex={-1}
      className="scroll-mt-20 rounded-sm text-sm text-destructive outline-none"
    >
      {message}
    </p>
  )
}
