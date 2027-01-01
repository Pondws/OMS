import { AuthGuard, StartPageRedirect } from "@/features/auth"

export default function Home() {
  return (
    <AuthGuard>
      <StartPageRedirect />
    </AuthGuard>
  )
}
