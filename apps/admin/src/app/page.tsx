import { redirect } from "next/navigation"

import { START_PAGE } from "@/lib/start-page"

export default function Home() {
  redirect(START_PAGE)
}
