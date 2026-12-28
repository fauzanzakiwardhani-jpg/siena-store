import type { Prisma } from '@prisma/client';
import type { NotifyTx } from './notificationService';
import type { TxRow } from './types';
import type { PaymentMethod, TxStatus } from './constants';

export type TxWithItems = Prisma.TransactionGetPayload<{
  include: { items: { include: { product: true } } };
}>;

export const withItems = { items: { include: { product: true } } } as const;

export function toNotifyTx(t: TxWithItems): NotifyTx {
  return {
    invoiceNumber: t.invoiceNumber,
    customerName: t.customerName,
    customerEmail: t.customerEmail,
    customerWhatsapp: t.customerWhatsapp,
    subtotal: t.subtotal,
    uniqueCode: t.uniqueCode,
    totalAmount: t.totalAmount,
    paymentMethod: t.paymentMethod,
    rejectionReason: t.rejectionReason,
    status: t.status,
    shippingCost: t.shippingCost,
    province: t.province,
    city: t.city,
    shippingAddress: t.shippingAddress,
    expiredAt: t.expiredAt,
    items: t.items.map((i) => ({ name: i.product.name, quantity: i.quantity, priceAtPurchase: i.priceAtPurchase })),
  };
}

export function toTxRow(t: TxWithItems): TxRow {
  return {
    id: t.id,
    invoiceNumber: t.invoiceNumber,
    customerName: t.customerName,
    customerEmail: t.customerEmail,
    customerWhatsapp: t.customerWhatsapp,
    province: t.province,
    city: t.city,
    shippingAddress: t.shippingAddress,
    subtotal: t.subtotal,
    shippingCost: t.shippingCost,
    shippingNote: t.shippingNote,
    uniqueCode: t.uniqueCode,
    totalAmount: t.totalAmount,
    paymentMethod: t.paymentMethod as PaymentMethod,
    rejectionReason: t.rejectionReason,
    courier: t.courier,
    trackingNumber: t.trackingNumber,
    shippingStatus: t.shippingStatus,
    status: t.status as TxStatus,
    expiredAt: t.expiredAt.toISOString(),
    createdAt: t.createdAt.toISOString(),
    items: t.items.map((i) => ({ name: i.product.name, quantity: i.quantity, priceAtPurchase: i.priceAtPurchase })),
  };
}
