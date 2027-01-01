import { ReactNode } from "react"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface CardBodyProps {
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
}

export function CardBody(props: CardBodyProps) {
  const { title, description, action, children } = props
  return (
    <Card className="w-full">
      <CardHeader className="flex flex-wrap">
        {/* กว้างอย่างน้อยเท่าคำที่ยาวสุด ปุ่มจึงลงบรรทัดใหม่เมื่ออยู่ข้างชื่อไม่พอ */}
        <div className="grid min-w-min flex-1 gap-1">
          <CardTitle>
            <h4 className="text-2xl">{title}</h4>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <CardAction className="max-w-full max-[22rem]:w-full max-[22rem]:*:w-full max-[22rem]:*:min-w-0">
          {action}
        </CardAction>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
