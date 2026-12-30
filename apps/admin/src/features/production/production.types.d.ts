import type {
  ListItemResponse,
  PRODUCTION_STEPS,
  PRODUCTION_VIEWS,
  TICKET_STATUSES,
  TicketResponse,
} from "./production.response"

export namespace ProductionType {
  export type View = (typeof PRODUCTION_VIEWS)[number]
  export type StepTo = (typeof PRODUCTION_STEPS)[number]

  export type ListItem = ListItemResponse
  export type Ticket = TicketResponse
  export type Item = Ticket["items"][number]
  export type Step = Ticket["steps"][number]

  export type ListParams = { view: View; customOnly: boolean }

  /** `from` กับ `updatedAt` คือสิ่งที่หน้าเว็บแสดงอยู่ ถ้าไม่ตรงกับปัจจุบัน API ตอบ 409 */
  export type StatusBody = {
    from: (typeof TICKET_STATUSES)[number]
    updatedAt: string
    to: StepTo
  }

  export type LoadedTicket = {
    ticket: Ticket
    /** เวลาที่ได้ลิงก์รูปมา ไม่ใช่เวลาที่โหลดใบงานล่าสุด */
    linksLoadedAt: number
  }
}
