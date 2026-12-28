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
      {/* จอแคบหรือตัวอักษรใหญ่ ปุ่มอยู่ข้างชื่อไม่พอ จึงย้ายลงมาใต้ชื่อ */}
      <CardHeader className="max-[22rem]:has-data-[slot=card-action]:grid-cols-1">
        <CardTitle>
          <h4 className="text-2xl">{title}</h4>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction className="max-[22rem]:col-start-1 max-[22rem]:row-span-1 max-[22rem]:row-start-3 max-[22rem]:w-full max-[22rem]:*:w-full max-[22rem]:*:min-w-0">
          {action}
        </CardAction>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
