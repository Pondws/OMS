import { AuthGuard, PermissionGuard } from "@/features/auth"

/** หน้าสำหรับพิมพ์ ไม่มีเมนูและแถบด้านบน แต่ยังตรวจล็อกอินและสิทธิ์เหมือนหน้าอื่น */
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <main className="min-h-svh bg-muted print:min-h-0 print:bg-white">
        <PermissionGuard>{children}</PermissionGuard>
      </main>
    </AuthGuard>
  )
}
