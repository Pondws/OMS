import { Prisma } from "../../../generated/prisma/client"
import { prisma } from "../../lib/prisma"
import { ROLE_PERMISSIONS } from "../../permissions"
import { UpdateStatus } from "../../shared/schemas/status"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { changeAccount } from "./change-account"
import { GetStaff, UpdateRole } from "./staff.schema"
import { staffSelect } from "./staff.select"

const buildStaffWhere = (viewerId: string, q: GetStaff): Prisma.UserWhereInput => ({
  id: { not: viewerId },
  role: q.role,
  status: q.status,
  ...(q.search && {
    OR: [{ name: containsInsensitive(q.search) }, { email: containsInsensitive(q.search) }],
  }),
})

export const staffService = {
  /** ไม่รวมบัญชีของคนที่ดูอยู่ */
  getAll: async (viewerId: string, query: GetStaff) => {
    const { skip, take } = getPagination(query.page, query.limit)
    const where = buildStaffWhere(viewerId, query)

    const [users, total, activeAdmins] = await Promise.all([
      prisma.user.findMany({
        where,
        select: staffSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      prisma.user.count({ where }),
      // นับคนที่ดูอยู่ด้วย จึงใช้ where ของรายการไม่ได้ และแค่ 2 คนก็รู้แล้วว่าเหลือคนเดียวหรือไม่
      prisma.user.findMany({
        where: { role: "ADMIN", status: "ACTIVE" },
        select: { id: true },
        take: 2,
      }),
    ])
    const lastAdminId = activeAdmins.length === 1 ? activeAdmins[0].id : null

    return {
      data: users.map((user) => ({ ...user, isLastActiveAdmin: user.id === lastAdminId })),
      meta: getPaginationMeta(query.page, query.limit, total),
      // กล่องเปลี่ยน role ใช้บอกว่าได้หรือเสียสิทธิ์อะไร หน้าเว็บจะได้ไม่ต้องมีตารางสิทธิ์อีกชุด
      rolePermissions: ROLE_PERMISSIONS,
    }
  },
  updateRole: (actorId: string, id: string, { role }: UpdateRole) =>
    changeAccount(id, { role }, actorId),
  updateStatus: (actorId: string, id: string, { status }: UpdateStatus) =>
    changeAccount(id, { status }, actorId),
}
