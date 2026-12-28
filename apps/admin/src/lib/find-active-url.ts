export function findActiveUrl(urls: string[], pathname: string) {
  return urls
    .filter((url) => pathname === url || pathname.startsWith(`${url}/`))
    .sort((a, b) => b.length - a.length)[0]
}
