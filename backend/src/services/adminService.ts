import { randomBytes } from 'crypto';
import { OrderStatus, Role } from '@prisma/client';
import { prisma } from '../config/database';
import { ApiError } from '../utils/http';

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface ProductInput {
  name: string;
  slug?: string;
  description: string;
  category: string;
  priceCents: number;
  stock: number;
  featured: boolean;
  imageUrl?: string | null;
}

export interface CouponInput {
  code: string;
  percentOff: number;
  active: boolean;
  expiresAt?: string | null;
  usageLimit?: number | null;
}

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export async function getStats() {
  const [users, products, orders, reviews, revenue] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.order.count(),
    prisma.review.count(),
    prisma.order.aggregate({
      _sum: { totalCents: true },
      where: { status: { in: [OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED] } },
    }),
  ]);
  return { users, products, orders, reviews, revenueCents: revenue._sum.totalCents ?? 0 };
}

export async function listUsers() {
  return prisma.user.findMany({ select: userSelect, orderBy: { createdAt: 'desc' } });
}

export async function updateUserRole(id: string, role: Role, currentUserId: string) {
  if (id === currentUserId && role !== Role.ADMIN) {
    throw new ApiError(400, 'SELF_DEMOTION', 'You cannot remove your own ADMIN role');
  }
  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
  return prisma.user.update({ where: { id }, data: { role }, select: userSelect });
}

export async function createProduct(input: ProductInput) {
  const slug = input.slug ?? `${slugify(input.name)}-${randomBytes(2).toString('hex')}`;
  return prisma.product.create({
    data: {
      name: input.name,
      slug,
      description: input.description,
      category: input.category,
      priceCents: input.priceCents,
      stock: input.stock,
      featured: input.featured,
      imageUrl: input.imageUrl,
    },
  });
}

export async function updateProduct(id: string, input: Partial<ProductInput>) {
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  return prisma.product.update({ where: { id }, data: input });
}

export async function deleteProduct(id: string) {
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  await prisma.product.delete({ where: { id } });
}

export async function listOrders() {
  return prisma.order.findMany({
    include: {
      items: true,
      coupon: true,
      payment: true,
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const existing = await prisma.order.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found');
  return prisma.order.update({
    where: { id },
    data: { status },
    include: { items: true, payment: true, user: { select: { id: true, name: true, email: true } } },
  });
}

export async function listAllCoupons() {
  return prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
}

export async function createCoupon(input: CouponInput) {
  return prisma.coupon.create({
    data: {
      code: input.code.toUpperCase(),
      percentOff: input.percentOff,
      active: input.active,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      usageLimit: input.usageLimit,
    },
  });
}

export async function updateCoupon(id: string, input: Partial<CouponInput>) {
  const existing = await prisma.coupon.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, 'COUPON_NOT_FOUND', 'Coupon not found');
  return prisma.coupon.update({
    where: { id },
    data: {
      ...(input.code ? { code: input.code.toUpperCase() } : {}),
      ...(input.percentOff !== undefined ? { percentOff: input.percentOff } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null } : {}),
      ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit } : {}),
    },
  });
}

export async function deleteCoupon(id: string) {
  const existing = await prisma.coupon.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, 'COUPON_NOT_FOUND', 'Coupon not found');
  await prisma.coupon.delete({ where: { id } });
}

export async function listReviews() {
  return prisma.review.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      product: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function setReviewActive(id: string, active: boolean) {
  const existing = await prisma.review.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Review not found');
  return prisma.review.update({ where: { id }, data: { active } });
}
