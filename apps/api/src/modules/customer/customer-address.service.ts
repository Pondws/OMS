import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { AddressBody, AddressParams } from "./customer.schema"
import { addressSelect } from "./customer.select"
import { lockCustomer } from "./lock-customer"

/** ล็อกลูกค้าก่อน เพราะที่อยู่หลักมีได้ที่เดียว คำขอที่มาพร้อมกันจึงต้องทำทีละคำขอ */
const withAddress = <T>(
  { id, addressId }: AddressParams,
  run: (tx: Prisma.TransactionClient, address: { isDefault: boolean }) => Promise<T>,
) =>
  prisma.$transaction(async (tx) => {
    await lockCustomer(tx, id)
    const address = await tx.customerAddress.findFirst({
      where: { id: addressId, customerId: id },
      select: { isDefault: true },
    })
    if (!address) throw new AppError(404, "ไม่พบที่อยู่นี้")
    return run(tx, address)
  })

export const customerAddressService = {
  create: (customerId: string, body: AddressBody) =>
    prisma.$transaction(async (tx) => {
      await lockCustomer(tx, customerId)
      const others = await tx.customerAddress.count({ where: { customerId } })
      return tx.customerAddress.create({
        data: { ...body, customerId, isDefault: others === 0 },
        select: addressSelect,
      })
    }),
  update: (params: AddressParams, body: AddressBody) =>
    withAddress(params, (tx) =>
      tx.customerAddress.update({
        where: { id: params.addressId },
        data: body,
        select: addressSelect,
      }),
    ),
  setDefault: (params: AddressParams) =>
    withAddress(params, async (tx) => {
      // ต้องเอาที่เดิมออกก่อน เพราะฐานข้อมูลห้ามมีที่อยู่หลักสองที่แม้ชั่วขณะ
      await tx.customerAddress.updateMany({
        where: { customerId: params.id, isDefault: true },
        data: { isDefault: false },
      })
      return tx.customerAddress.update({
        where: { id: params.addressId },
        data: { isDefault: true },
        select: addressSelect,
      })
    }),
  delete: (params: AddressParams) =>
    withAddress(params, async (tx, { isDefault }) => {
      await tx.customerAddress.delete({ where: { id: params.addressId } })
      if (!isDefault) return

      const next = await tx.customerAddress.findFirst({
        where: { customerId: params.id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true },
      })
      if (next) {
        await tx.customerAddress.update({ where: { id: next.id }, data: { isDefault: true } })
      }
    }),
}
