import type { ReactNode, Ref } from "react"

import { FULFILLMENT_TEXT } from "@/features/order"
import { formatThaiDateTime, formatThaiDay, toThaiTime } from "@/lib/day"
import { formatOrderNumber } from "@/lib/order-ref"

import { getPrepareText, getQuantityText } from "./production.display"
import type { ProductionType } from "./production.types"

type Props = {
  ticket: ProductionType.Ticket
  printedAt: number
  ref?: Ref<HTMLElement>
}

function Allergies({
  customerAllergies,
  allergyNote,
}: Pick<ProductionType.Ticket, "customerAllergies" | "allergyNote">) {
  const sources = [
    { label: "จากข้อมูลลูกค้า", text: customerAllergies },
    { label: "แจ้งในออเดอร์นี้", text: allergyNote },
  ].filter(({ text }) => text)
  if (sources.length === 0) return <p>ไม่ได้แจ้งแพ้อาหาร</p>

  return (
    <div className="border-4 border-black p-[2mm] font-bold">
      <p className="text-[18pt]">แพ้อาหาร</p>
      {sources.map(({ label, text }) => (
        <div key={label}>
          <p className="font-medium">{label}</p>
          <p className="text-[16pt] whitespace-pre-line">{text}</p>
        </div>
      ))}
    </div>
  )
}

function Item({ item }: { item: ProductionType.Item }) {
  return (
    <li className="space-y-[1mm] border-t border-black py-[2mm]">
      <div className="flex items-start justify-between gap-[3mm] text-[14pt] font-bold">
        <p className="min-w-0">{item.name}</p>
        <p className="shrink-0">{getQuantityText(item)}</p>
      </div>
      {item.variantLabel && <p>{item.variantLabel}</p>}
      {item.components.length > 0 && (
        <ul>
          {item.components.map(({ name, variantLabel, quantity }, index) => (
            // ของในเซ็ตไม่มี id และลำดับมาจาก API
            <li key={index} className="flex items-start justify-between gap-[3mm]">
              <span className="min-w-0">
                {name}
                {variantLabel && ` (${variantLabel})`}
              </span>
              <span className="shrink-0 font-bold">{getPrepareText(quantity, item.quantity)}</span>
            </li>
          ))}
        </ul>
      )}
      {item.cakeMessage && (
        <div>
          <p>ข้อความบนเค้ก</p>
          <p className="text-[24pt] font-bold whitespace-pre-line">{item.cakeMessage}</p>
        </div>
      )}
      {item.details && <p className="whitespace-pre-line">{item.details}</p>}
    </li>
  )
}

const Section = ({ children }: { children: ReactNode }) => (
  <div className="border-t border-black py-[2mm]">{children}</div>
)

/**
 * เครื่องพิมพ์ 80 มม. พิมพ์ได้กว้าง 72 มม. ขนาดตัวอักษรใช้ pt ไม่ใช้ rem
 * เพราะค่าขนาดตัวอักษรของเบราว์เซอร์ต้องไม่ทำให้เล็กกว่า 12pt
 */
export function TicketPaper({ ticket, printedAt, ref }: Props) {
  return (
    <article
      ref={ref}
      // geometricPrecision ทำให้ตัวอักษรบนจอกว้างเท่าตอนพิมพ์ ความยาวที่วัดบนจอจึงใช้กับกระดาษได้
      className="mx-auto w-[72mm] py-[4mm] text-[12pt] leading-normal font-medium wrap-anywhere text-black [text-rendering:geometricPrecision]"
    >
      <h1 className="text-[20pt] font-bold">ใบงาน {formatOrderNumber(ticket.number)}</h1>
      <p className="text-[32pt] leading-tight font-bold">
        {toThaiTime(Date.parse(ticket.dueAt))} น.
      </p>
      <p className="text-[18pt] font-bold">{formatThaiDay(ticket.dueAt)}</p>
      <p>{FULFILLMENT_TEXT[ticket.fulfillment]}</p>

      <div className="py-[2mm]">
        <Allergies {...ticket} />
      </div>

      <ul>
        {ticket.items.map((item, index) => (
          // รายการไม่มี id และลำดับมาจาก API
          <Item key={index} item={item} />
        ))}
      </ul>

      {ticket.imageCount > 0 && (
        <Section>
          <p className="font-bold">มีรูปตัวอย่าง {ticket.imageCount.toLocaleString()} รูป ดูในระบบ</p>
        </Section>
      )}

      {ticket.instructions && (
        <Section>
          <p className="font-bold">คำขอพิเศษ</p>
          <p className="whitespace-pre-line">{ticket.instructions}</p>
        </Section>
      )}

      <Section>
        <p>พิมพ์เมื่อ {formatThaiDateTime(new Date(printedAt).toISOString())}</p>
        <p className="font-bold">ตรวจข้อมูลล่าสุดในระบบก่อนทำ</p>
      </Section>
    </article>
  )
}
