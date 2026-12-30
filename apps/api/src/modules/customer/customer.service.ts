import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { toAppError } from "../../errors/prisma-error"
import { prisma } from "../../lib/prisma"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import { getPaginationMeta } from "../../utils/pagination"
import { findPage } from "../../utils/sorting"
import { CreateCustomer, GetCustomers, stripPhone, UpdateCustomer } from "./customer.schema"
import { customerDetailSelect, customerListSelect } from "./customer.select"
import { customerSort } from "./customer.sort"
import { eraseCustomer } from "./erase-customer"
import { CUSTOMER_NOT_FOUND } from "./lock-customer"
import { getOpenMoney } from "./open-money"

const buildCustomerWhere = ({ search }: GetCustomers): Prisma.CustomerWhereInput => {
  if (!search) return { deletedAt: null }

  const phone = stripPhone(search)
  return {
    deletedAt: null,
    OR: [
      { name: containsInsensitive(search) },
      { email: containsInsensitive(search) },
      ...(/^[0-9]+$/.test(phone) ? [{ phone: { contains: phone } }] : []),
    ],
  }
}

/** customer.sort.ts นับออเดอร์ชุดเดียวกัน แก้แล้วต้องแก้ทั้งสองที่ */
const getOrderTotals = async (customerIds: string[]) => {
  const totals = await prisma.order.groupBy({
    by: ["customerId"],
    where: { customerId: { in: customerIds }, status: { not: "CANCELLED" } },
    _count: { _all: true },
    _sum: { total: true },
    _max: { createdAt: true },
  })
  return new Map(totals.map((row) => [row.customerId, row]))
}

/** ใช้ unique ในฐานข้อมูลตัดสินที่เดียว สองคนที่บันทึกเบอร์เดียวกันพร้อมกันจึงได้คำตอบแบบเดียวกัน */
const withPhoneOwner = async <T>(phone: string, write: () => Promise<T>) => {
  try {
    return await write()
  } catch (error) {
    const appError = toAppError(error)
    if (appError?.field !== "phone") throw error

    const owner = await prisma.customer.findFirst({
      where: { phone, deletedAt: null },
      select: { id: true, name: true },
    })
    // เจ้าของเบอร์อาจเพิ่งเปลี่ยนเบอร์หรือถูกลบไป
    if (!owner) throw error
    throw new AppError(appError.statusCode, appError.message, appError.field, owner)
  }
}

const findCustomer = async (client: Prisma.TransactionClient, id: string) => {
  const customer = await client.customer.findFirst({
    where: { id, deletedAt: null },
    select: customerDetailSelect,
  })
  if (!customer) throw new AppError(404, CUSTOMER_NOT_FOUND)
  return customer
}

const DEFAULT_ORDER = [
  { createdAt: "desc" },
  { id: "desc" },
] satisfies Prisma.CustomerOrderByWithRelationInput[]

export const customerService = {
  getAll: async (query: GetCustomers) => {
    const where = buildCustomerWhere(query)

    const [customers, total] = await Promise.all([
      findPage({
        query,
        columns: customerSort,
        joins: Prisma.sql`JOIN customer ON customer.id = matched.id`,
        findIds: () =>
          prisma.customer.findMany({ where, select: { id: true }, orderBy: DEFAULT_ORDER }),
        findRows: (page) =>
          prisma.customer.findMany({
            ...page,
            where: { AND: [where, page.where] },
            select: customerListSelect,
            orderBy: DEFAULT_ORDER,
          }),
      }),
      prisma.customer.count({ where }),
    ])
    const totals = await getOrderTotals(customers.map(({ id }) => id))

    return {
      data: customers.map((customer) => {
        const orders = totals.get(customer.id)
        return {
          ...customer,
          orderCount: orders?._count._all ?? 0,
          totalSpent: orders?._sum.total?.toFixed(2) ?? "0.00",
          lastOrderedAt: orders?._max.createdAt ?? null,
        }
      }),
      meta: getPaginationMeta(query.page, query.limit, total),
    }
  },
  getById: (id: string) => findCustomer(prisma, id),
  create: (body: CreateCustomer) =>
    withPhoneOwner(body.phone, () =>
      prisma.customer.create({ data: body, select: customerDetailSelect }),
    ),
  update: (id: string, { updatedAt, ...body }: UpdateCustomer) =>
    withPhoneOwner(body.phone, () =>
      // อ่านกลับใน transaction เดียวกัน ไม่งั้นอาจได้ค่าที่คนอื่นบันทึกต่อท้ายไปแทน
      prisma.$transaction(async (tx) => {
        const { count } = await tx.customer.updateMany({
          where: { id, deletedAt: null, updatedAt },
          data: { ...body, updatedAt: nextUpdatedAt(updatedAt) },
        })
        const customer = await findCustomer(tx, id)
        if (count === 0) throw new AppError(409, "มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่")
        return customer
      }),
    ),
  getOpenMoney,
  delete: eraseCustomer,
}
