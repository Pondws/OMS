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
      <CardHeader>
        <CardTitle>
          <h4 className="text-2xl">{title}</h4>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>{action}</CardAction>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
