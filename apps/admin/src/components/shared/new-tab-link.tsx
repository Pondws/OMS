import Link from "next/link"
import { ExternalLink } from "lucide-react"

type Props = {
  href: string
  children: string
}

/** เปิดแท็บใหม่ เพื่อให้ค่าที่กำลังกรอกในฟอร์มยังอยู่ */
export function NewTabLink({ href, children }: Props) {
  return (
    <Link
      href={href}
      target="_blank"
      className="inline-flex items-center gap-1 rounded-sm text-sm whitespace-nowrap text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
      <ExternalLink className="size-3.5" aria-hidden />
      <span className="sr-only">(เปิดแท็บใหม่)</span>
    </Link>
  )
}
