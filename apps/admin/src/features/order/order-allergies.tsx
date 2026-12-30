import { AllergyAlert } from "@/components/shared/allergy-alert"

type Props = {
  customerAllergies: string | null | undefined
  allergyNote: string | null
}

export function OrderAllergies({ customerAllergies, allergyNote }: Props) {
  const sources = [
    { label: "ข้อมูลลูกค้าตอนนี้", text: customerAllergies },
    { label: "แจ้งในออเดอร์นี้", text: allergyNote },
  ].filter(({ text }) => text)
  if (sources.length === 0) return null

  return (
    <AllergyAlert>
      <dl className="space-y-1">
        {sources.map(({ label, text }) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground-strong">{label}</dt>
            <dd className="font-medium whitespace-pre-line">{text}</dd>
          </div>
        ))}
      </dl>
    </AllergyAlert>
  )
}
