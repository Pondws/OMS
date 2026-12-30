import { findActiveUrl } from "./find-active-url"
import { MODULE_PAGES } from "./module-pages"
import { ALERT_TEXT } from "./options"

export type Crumb = { name: string; path?: string }

export function getBreadcrumbs(pathname: string): Crumb[] {
  const pages = Object.values(MODULE_PAGES)
  const path = findActiveUrl(
    pages.map((page) => page.path),
    pathname,
  )
  const page = pages.find((item) => item.path === path)
  if (!page) return []

  const [record, ...deeper] = pathname.slice(page.path.length).split("/").filter(Boolean)
  if (record && deeper.join("/") === "edit" && "recordName" in page) {
    return [
      { name: page.name, path: page.path },
      { name: page.recordName, path: `${page.path}/${record}` },
      { name: `${ALERT_TEXT.action.update}${page.name}` },
    ]
  }
  if (deeper.length) return []
  if (!record) {
    const parent =
      "parentPath" in page ? pages.find((item) => item.path === page.parentPath) : undefined
    const crumb = { name: page.name }
    return parent ? [{ name: parent.name, path: parent.path }, crumb] : [crumb]
  }

  if (record !== "new" && "recordName" in page) {
    return [{ name: page.name, path: page.path }, { name: page.recordName }]
  }

  const action = ALERT_TEXT.action[record === "new" ? "create" : "update"]
  return [{ name: page.name, path: page.path }, { name: `${action}${page.name}` }]
}

export function getPageTitle(pathname: string) {
  return getBreadcrumbs(pathname).at(-1)?.name
}
