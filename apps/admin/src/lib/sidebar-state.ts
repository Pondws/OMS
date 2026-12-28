export const SIDEBAR_COOKIE_NAME = "sidebar_state"

export function readSidebarCookie(cookie: string) {
  return !cookie.split("; ").includes(`${SIDEBAR_COOKIE_NAME}=false`)
}

type SidebarChoices = {
  isTablet: boolean
  tabletOpen: boolean
  /** ค่าที่กดเลือกบนเดสก์ท็อปในรอบนี้ */
  desktopChoice?: boolean
  savedOpen: boolean
}

export function isSidebarOpen({ isTablet, tabletOpen, desktopChoice, savedOpen }: SidebarChoices) {
  return isTablet ? tabletOpen : (desktopChoice ?? savedOpen)
}
