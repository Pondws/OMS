type ClickedLink = { href: string; target: string; isDownload: boolean }
type Click = Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">

/** path ที่ลิงก์จะพาออกจากหน้านี้ ไม่ใช่การออกจากหน้าคืน null */
export const getLeavePath = (link: ClickedLink, click: Click, currentHref: string) => {
  if (click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) {
    return null
  }
  if ((link.target && link.target !== "_self") || link.isDownload) return null

  const current = new URL(currentHref)
  const next = new URL(link.href, current)
  if (next.origin !== current.origin) return null

  const path = next.pathname + next.search
  if (path === current.pathname + current.search) return null
  return path + next.hash
}
