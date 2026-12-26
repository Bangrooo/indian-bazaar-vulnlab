import { prisma } from '../config/database';
import { ApiError } from '../utils/http';
import { getProduct } from './commerceService';

export interface AddressInput {
  label?: string;
  type?: 'SHIPPING' | 'BILLING';
  isDefault?: boolean;
  fullName: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export async function listAddresses(userId: string) {
  return prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }] });
}

export async function createAddress(userId: string, input: AddressInput) {
  return prisma.$transaction(async (tx) => {
    if (input.isDefault) await tx.address.updateMany({ where: { userId, type: input.type ?? 'SHIPPING' }, data: { isDefault: false } });
    return tx.address.create({ data: {
      userId,
      label: input.label ?? 'Home',
      type: input.type ?? 'SHIPPING',
      isDefault: input.isDefault ?? false,
      fullName: input.fullName,
      line1: input.line1,
      line2: input.line2,
      city: input.city,
      state: input.state,
      postalCode: input.postalCode,
      country: input.country,
    } });
  });
}

export async function updateAddress(userId: string, id: string, input: AddressInput) {
  const existing = await prisma.address.findFirst({ where: { id, userId } });
  if (!existing) throw new ApiError(404, 'ADDRESS_NOT_FOUND', 'Address not found');
  return prisma.$transaction(async (tx) => {
    if (input.isDefault) await tx.address.updateMany({ where: { userId, type: existing.type }, data: { isDefault: false } });
    return tx.address.update({ where: { id }, data: {
      ...input,
      isDefault: input.isDefault ?? existing.isDefault,
    } });
  });
}

export async function deleteAddress(userId: string, id: string) {
  const result = await prisma.address.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new ApiError(404, 'ADDRESS_NOT_FOUND', 'Address not found');
}

export async function listWishlist(userId: string) {
  const items = await prisma.wishlistItem.findMany({ where: { userId }, include: { product: true }, orderBy: { createdAt: 'desc' } });
  return items.map((item) => ({ id: item.id, productId: item.productId, createdAt: item.createdAt, product: item.product }));
}

export async function addWishlistItem(userId: string, productId: string) {
  const product = await getProduct(productId);
  const item = await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId, productId: product.id } },
    update: {},
    create: { userId, productId: product.id },
  });
  return item;
}

export async function removeWishlistItem(userId: string, productId: string) {
  const product = await getProduct(productId);
  const result = await prisma.wishlistItem.deleteMany({ where: { userId, productId: product.id } });
  if (result.count === 0) throw new ApiError(404, 'WISHLIST_ITEM_NOT_FOUND', 'Item is not in your wishlist');
}

export async function submitContact(input: { name: string; email: string; message: string }) {
  return prisma.contactMessage.create({ data: { name: input.name, email: input.email.toLowerCase(), message: input.message } });
}
