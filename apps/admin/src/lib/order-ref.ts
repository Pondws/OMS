import { MODULE_PAGES } from "./module-pages"

export const formatOrderNumber = (number: number) => `#${number}`

export const getOrderPath = (id: string) => `${MODULE_PAGES.order.path}/${id}`
