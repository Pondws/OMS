import { Prisma } from "../../generated/prisma/client"
import { prisma } from "../lib/prisma"
import { getPagination } from "./pagination"

/** ค่าที่ใช้เรียงของแต่ละ `sortBy` เขียนไว้ในโค้ดเท่านั้น ถ้ามีหลายค่า ค่าหลังใช้ตัดสินเมื่อทุกคอลัมน์ที่เลือกเท่ากัน */
export type SortColumns<TKey extends string> = Record<TKey, Prisma.Sql | Prisma.Sql[]>

export const SORT_DIRS = ["asc", "desc"] as const

export type Sort<TKey extends string> = { sortBy: TKey; sortDir: (typeof SORT_DIRS)[number] }

/** ลำดับของฐานข้อมูลขึ้นกับเครื่องที่ติดตั้ง บางเครื่องเรียง "เค้ก" ไว้หลัง "ฮ" */
export const thaiText = (column: Prisma.Sql) => Prisma.sql`${column} COLLATE "th-x-icu"`

const DIRECTION = {
  asc: Prisma.sql`ASC NULLS LAST`,
  desc: Prisma.sql`DESC NULLS LAST`,
}

/**
 * ส่วนหน้าของ ORDER BY รวมจุลภาคท้าย ว่างเมื่อไม่ได้เลือกคอลัมน์
 * ต้องต่อด้วยลำดับเริ่มต้นที่จบด้วยค่าไม่ซ้ำ ไม่งั้นแถวที่ค่าเท่ากันอาจซ้ำหรือหายข้ามหน้า
 */
export const sortFirst = <TKey extends string>(columns: SortColumns<TKey>, sort: Sort<TKey>[]) => {
  if (!sort.length) return Prisma.empty
  const levels = sort.map(({ sortBy, sortDir }) =>
    [columns[sortBy]].flat().map((column) => Prisma.sql`${column} ${DIRECTION[sortDir]}`),
  )
  // ค่าตัดสินไม่ซ้ำกัน ถ้าอยู่ก่อนคอลัมน์ถัดไป คอลัมน์นั้นจะไม่มีผล
  const terms = [
    ...levels.map(([column]) => column),
    ...levels.flatMap(([, ...tieBreakers]) => tieBreakers),
  ]
  return Prisma.sql`${Prisma.join(terms)},`
}

type PageQuery<TKey extends string> = { sort: Sort<TKey>[]; page: number; limit: number }

type Source<TKey extends string> = {
  columns: SortColumns<TKey>
  /** ตารางที่ต่อกับ `matched.id` */
  joins: Prisma.Sql
}

/** เลือก id ของหน้านั้นจากทุก id ที่ตรงตัวกรอง ค่าที่เท่ากันคงลำดับเดิมของ ids */
export const sortedPageIds = async <TKey extends string>(
  ids: string[],
  { columns, joins }: Source<TKey>,
  query: PageQuery<TKey>,
) => {
  const { skip, take } = getPagination(query.page, query.limit)
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT matched.id
    FROM unnest(${ids}::uuid[]) WITH ORDINALITY AS matched(id, position)
    ${joins}
    ORDER BY ${sortFirst(columns, query.sort)} matched.position
    LIMIT ${take} OFFSET ${skip}
  `
  return rows.map(({ id }) => id)
}

/** แถวที่เพิ่งถูกลบระหว่างอ่านจะหาไม่เจอ จึงถูกข้าม */
export const inIdOrder = <TRow extends { id: string }>(ids: string[], rows: TRow[]) => {
  const rowOf = new Map(rows.map((row) => [row.id, row]))
  return ids.flatMap((id) => rowOf.get(id) ?? [])
}

/**
 * หนึ่งหน้าของรายการที่กรองด้วย Prisma แต่บางคอลัมน์ `orderBy` ของ Prisma เรียงไม่ได้
 * จึงให้ Prisma หา id ที่ตรงตัวกรองก่อน แล้วเรียงด้วย SQL เงื่อนไขกรองจึงมีที่เดียว
 */
export const findPage = async <TKey extends string, TRow extends { id: string }>({
  query,
  findIds,
  findRows,
  ...source
}: Source<TKey> & {
  query: PageQuery<TKey>
  /** ทุกแถวที่ตรงตัวกรอง ตามลำดับเริ่มต้น */
  findIds: () => Promise<{ id: string }[]>
  /** ต้องใช้ตัวกรองเดิมร่วมกับ `where` ที่ได้ เพราะแถวอาจเพิ่งถูกลบหรือแก้ */
  findRows: (page: {
    where: { id?: { in: string[] } }
    skip?: number
    take?: number
  }) => Promise<TRow[]>
}) => {
  if (!query.sort.length) return findRows({ where: {}, ...getPagination(query.page, query.limit) })

  const matches = await findIds()
  const ids = await sortedPageIds(
    matches.map(({ id }) => id),
    source,
    query,
  )
  return inIdOrder(ids, await findRows({ where: { id: { in: ids } } }))
}
