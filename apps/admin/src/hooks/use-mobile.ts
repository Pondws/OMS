import * as React from "react"

// ใช้ rem ให้ตรงกับ md: และ lg: ของ Tailwind เมื่อผู้ใช้ขยายตัวอักษรของเบราว์เซอร์
const MOBILE_QUERY = "(max-width: 47.999rem)"
const TABLET_QUERY = "(min-width: 48rem) and (max-width: 63.999rem)"

function useMediaQuery(query: string) {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => mql.removeEventListener("change", onChange)
    },
    [query],
  )

  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const useIsMobile = () => useMediaQuery(MOBILE_QUERY)
export const useIsTablet = () => useMediaQuery(TABLET_QUERY)
