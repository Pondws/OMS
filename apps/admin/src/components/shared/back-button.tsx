import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"

/** ปุ่มกลับของทุกหน้า ใส่ `onClick` แทน `href` เมื่อต้องถามก่อนออก */
export function BackButton(props: { href: string } | { onClick: () => void }) {
  const content = (
    <>
      <ArrowLeft />
      กลับ
    </>
  )

  if ("href" in props) {
    return (
      <Link href={props.href} className={buttonVariants({ variant: "outline" })}>
        {content}
      </Link>
    )
  }
  return (
    <Button type="button" variant="outline" onClick={props.onClick}>
      {content}
    </Button>
  )
}
