import Link from "next/link"

type Props = {
  href: string
  label: string
  value: string
  detail?: string
}

export function FigureLink({ href, label, value, detail }: Props) {
  return (
    <Link
      href={href}
      className="block min-w-0 rounded-md border p-3 hover:border-selected-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span className="block text-sm text-muted-foreground-strong">{label}</span>
      <span className="block text-2xl font-bold tabular-nums wrap-anywhere">{value}</span>
      {detail && <span className="block text-sm tabular-nums">{detail}</span>}
    </Link>
  )
}
