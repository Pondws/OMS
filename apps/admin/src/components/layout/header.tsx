import { ReactNode } from "react"

interface HeaderProps {
  title: string
  actionButton?: ReactNode
  filterBox?: ReactNode
}

export function Header(props: HeaderProps) {
  const { title, actionButton, filterBox } = props
  return (
    <header id="header-box" className="flex flex-col gap-3 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="min-w-0 text-3xl font-bold wrap-anywhere">{title}</h1>
        <div className="ml-auto flex gap-2 flex-wrap justify-end">{actionButton}</div>
      </div>
      {/* DatePicker วัดความกว้างจากกล่องนี้ */}
      {filterBox && <div className="@container">{filterBox}</div>}
    </header>
  )
}
