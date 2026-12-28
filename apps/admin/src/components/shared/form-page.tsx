import type { ReactNode } from "react"

import { Header } from "@/components/layout/header"

type Props = {
  title: string
  /** ปุ่มของฟอร์ม เช่น กลับ และ บันทึก */
  actions: ReactNode
  children: ReactNode
}

/** กรอบของหน้าฟอร์ม: ปุ่มอยู่บนหัวหน้า ส่วนมือถือติดด้านล่างจอ */
export function FormPage({ title, actions, children }: Props) {
  return (
    <div className="flex min-h-full flex-col p-4 max-md:pb-0">
      <Header
        title={title}
        actionButton={<div className="flex gap-2 max-md:hidden">{actions}</div>}
      />

      {children}

      {/* แสดงซ้ำแทนการย้ายปุ่มด้วย CSS เพื่อให้ลำดับโฟกัสบนมือถืออยู่หลังช่องกรอก */}
      <div
        data-slot="form-actions"
        className="sticky bottom-0 z-20 -mx-4 mt-auto flex flex-wrap gap-2 border-t bg-background p-4 *:flex-1 *:px-3! md:hidden"
      >
        {actions}
      </div>
    </div>
  )
}
