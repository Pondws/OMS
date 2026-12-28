import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { AuthGuard } from "@/features/auth"

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="flex min-h-0 flex-col">
          <div className="shrink-0 px-3 pt-2.5">
            <SidebarTrigger />
          </div>

          <main className="min-h-0 flex-1">{children}</main>
        </SidebarInset>
      </SidebarProvider>
    </AuthGuard>
  )
}
