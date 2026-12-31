import { ErrorState } from "@/components/shared/error-state"

export function LoadError({ onRetry }: { onRetry: () => void }) {
  // ปุ่มใน ErrorState สูงตามหน้าอื่น หน้านี้ใช้บนแท็บเล็ตจึงต้องสูง 48px
  return (
    <div className="[&_button]:min-h-12">
      <ErrorState onRetry={onRetry} />
    </div>
  )
}
