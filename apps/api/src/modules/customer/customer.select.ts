import { Prisma } from "../../../generated/prisma/client"

export const customerListSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
} satisfies Prisma.CustomerSelect

export const addressSelect = {
  id: true,
  label: true,
  recipientName: true,
  recipientPhone: true,
  address: true,
  postalCode: true,
  isDefault: true,
} satisfies Prisma.CustomerAddressSelect

export const customerDetailSelect = {
  ...customerListSelect,
  allergies: true,
  note: true,
  createdAt: true,
  updatedAt: true,
  addresses: {
    select: addressSelect,
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }, { id: "asc" }],
  },
} satisfies Prisma.CustomerSelect
