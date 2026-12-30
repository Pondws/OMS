import { AppSidebar } from "@/components/layout/app-sidebar"
import { LeaveGuardProvider } from "@/components/layout/leave-guard-provider"
import { Topbar } from "@/components/layout/topbar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AuthGuard, PermissionGuard } from "@/features/auth"

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <SidebarProvider>
        <a
          href="#main-content"
          className="sr-only rounded-sm bg-primary text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2"
        >
          ข้ามไปเนื้อหาหลัก
        </a>
        <LeaveGuardProvider>
          <AppSidebar />
          <SidebarInset>
            <Topbar />
            <main id="main-content" tabIndex={-1} className="min-h-0 flex-1 -outline-offset-2">
              <PermissionGuard>{children}</PermissionGuard>
            </main>
          </SidebarInset>
        </LeaveGuardProvider>
      </SidebarProvider>
    </AuthGuard>
  )
}
