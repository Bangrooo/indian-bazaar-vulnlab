import { randomBytes } from 'crypto';
import { OrderStatus, Role, type Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import type { AuthContext } from '../types/auth';
import { calculateDiscount, calculateSubtotal, escapeHtml, formatMoney } from '../utils/commerce';
import { ApiError } from '../utils/http';

export interface ProductQuery {
  search?: string;
  category?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  sort?: 'newest' | 'price-asc' | 'price-desc' | 'name';
  featured?: boolean;
}

export async function listProducts(query: string | ProductQuery = {}) {
  const options = typeof query === 'string' ? { search: query } : query;
  const search = options.search?.trim();
  const category = options.category?.trim();
  const orderBy: Prisma.ProductOrderByWithRelationInput = options.sort === 'price-asc'
    ? { priceCents: 'asc' }
    : options.sort === 'price-desc'
      ? { priceCents: 'desc' }
      : options.sort === 'name'
        ? { name: 'asc' }
        : { createdAt: 'desc' };
  return prisma.product.findMany({
    where: {
      ...(search ? { OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ] } : {}),
      ...(category ? { category: { equals: category, mode: 'insensitive' } } : {}),
      ...(options.minPriceCents !== undefined || options.maxPriceCents !== undefined
        ? { priceCents: {
            ...(options.minPriceCents !== undefined ? { gte: options.minPriceCents } : {}),
            ...(options.maxPriceCents !== undefined ? { lte: options.maxPriceCents } : {}),
          } }
        : {}),
      ...(options.featured !== undefined ? { featured: options.featured } : {}),
    },
    include: { reviews: { where: { active: true }, select: { rating: true } } },
    orderBy,
  });
}

export async function listCoupons() {
  return prisma.coupon.findMany({
    where: { active: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
    orderBy: { code: 'asc' },
  });
}

export async function getProduct(idOrSlug: string) {
  const product = await prisma.product.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
  });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  return product;
}

export async function listCategories() {
  return prisma.product.findMany({ distinct: ['category'], select: { category: true }, orderBy: { category: 'asc' } });
}

export async function getCart(userId: string) {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    include: { product: true },
    orderBy: { createdAt: 'asc' },
  });
  return {
    items: items.map((item) => ({ id: item.id, productId: item.productId, quantity: item.quantity, product: item.product })),
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotalCents: calculateSubtotal(items),
  };
}

export async function addCartItem(userId: string, productId: string, quantity: number) {
  const product = await getProduct(productId);
  const existing = await prisma.cartItem.findUnique({ where: { userId_productId: { userId, productId: product.id } } });
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  if (nextQuantity > product.stock) throw new ApiError(400, 'INSUFFICIENT_STOCK', 'Quantity exceeds available stock');
  if (existing) return prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: nextQuantity } });
  return prisma.cartItem.create({ data: { userId, productId: product.id, quantity } });
}

export async function updateCartItem(userId: string, productIdOrSlug: string, quantity: number) {
  const product = await getProduct(productIdOrSlug);
  if (quantity > product.stock) throw new ApiError(400, 'INSUFFICIENT_STOCK', 'Quantity exceeds available stock');
  const result = await prisma.cartItem.updateMany({ where: { userId, productId: product.id }, data: { quantity } });
  if (result.count === 0) throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found');
}

export async function removeCartItem(userId: string, productIdOrSlug: string) {
  const product = await getProduct(productIdOrSlug);
  const result = await prisma.cartItem.deleteMany({ where: { userId, productId: product.id } });
  if (result.count === 0) throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found');
}

export interface CheckoutAddress {
  fullName: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CheckoutInput {
  couponCode?: string;
  shippingAddress: CheckoutAddress;
  billingAddress: CheckoutAddress;
}

export function calculateShipping(subtotalAfterDiscount: number): number {
  // INR minor units: free shipping at ₹999, otherwise a ₹99 demonstration fee.
  if (subtotalAfterDiscount === 0 || subtotalAfterDiscount >= 99_900) return 0;
  return 9_900;
}

export async function quoteCheckout(userId: string, couponCode?: string) {
  const cartItems = await prisma.cartItem.findMany({ where: { userId }, include: { product: true } });
  if (cartItems.length === 0) throw new ApiError(400, 'EMPTY_CART', 'Add a product before checking out');
  const subtotalCents = calculateSubtotal(cartItems);
  let coupon = null;
  if (couponCode) {
    coupon = await prisma.coupon.findUnique({ where: { code: couponCode.trim().toUpperCase() } });
    if (!coupon || !coupon.active || (coupon.expiresAt && coupon.expiresAt <= new Date())) {
      throw new ApiError(400, 'INVALID_COUPON', 'Coupon is invalid, inactive, or expired');
    }
  }
  const discountCents = coupon ? calculateDiscount(subtotalCents, coupon.percentOff) : 0;
  const shippingCents = calculateShipping(subtotalCents - discountCents);
  return {
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents: subtotalCents - discountCents + shippingCents,
    coupon: coupon ? { code: coupon.code, percentOff: coupon.percentOff } : null,
  };
}

export async function checkout(userId: string, input: CheckoutInput) {
  return prisma.$transaction(async (tx) => {
    const cartItems = await tx.cartItem.findMany({ where: { userId }, include: { product: true } });
    if (cartItems.length === 0) throw new ApiError(400, 'EMPTY_CART', 'Add a product before checking out');
    for (const item of cartItems) {
      if (item.quantity > item.product.stock) throw new ApiError(409, 'INSUFFICIENT_STOCK', `${item.product.name} does not have enough stock`);
    }
    const subtotalCents = calculateSubtotal(cartItems);
    let coupon = null;
    if (input.couponCode) {
      coupon = await tx.coupon.findUnique({ where: { code: input.couponCode.trim().toUpperCase() } });
      if (!coupon || !coupon.active || (coupon.expiresAt && coupon.expiresAt <= new Date())) {
        throw new ApiError(400, 'INVALID_COUPON', 'Coupon is invalid, inactive, or expired');
      }
    }
    const discountCents = coupon ? calculateDiscount(subtotalCents, coupon.percentOff) : 0;
    const shippingCents = calculateShipping(subtotalCents - discountCents);
    const totalCents = subtotalCents - discountCents + shippingCents;
    const orderNumber = `NM-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId,
        status: OrderStatus.PAID,
        subtotalCents,
        discountCents,
        shippingCents,
        totalCents,
        couponId: coupon?.id,
        shippingAddress: { ...input.shippingAddress },
        billingAddress: { ...input.billingAddress },
        items: { create: cartItems.map((item) => ({
          productId: item.productId,
          productName: item.product.name,
          unitPriceCents: item.product.priceCents,
          quantity: item.quantity,
        })) },
        payment: { create: {
          provider: 'SIMULATED',
          status: 'PAID',
          reference: `SIM-${randomBytes(8).toString('hex').toUpperCase()}`,
          amountCents: totalCents,
        } },
      },
      include: { items: true, coupon: true, payment: true },
    });
    if (coupon) {
      // Record coupon usage for the completed order.
      await tx.coupon.update({ where: { id: coupon.id }, data: { useCount: { increment: 1 } } });
    }
    for (const item of cartItems) {
      await tx.product.update({ where: { id: item.productId }, data: { stock: { decrement: item.quantity } } });
    }
    await tx.cartItem.deleteMany({ where: { userId } });
    return order;
  });
}

export const orderInclude = {
  items: true,
  coupon: true,
  payment: true,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.OrderInclude;

export async function listOrders(user: AuthContext['user']) {
  return prisma.order.findMany({
    where: user.role === Role.ADMIN ? undefined : { userId: user.id },
    include: orderInclude,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getOrderForUser(id: string, user: AuthContext['user'], enforceOwnership = true) {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found');
  if (enforceOwnership && user.role !== Role.ADMIN && order.userId !== user.id) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to view this order');
  }
  return order;
}

export interface InvoiceOrder {
  orderNumber: string;
  createdAt: Date;
  status: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents?: number;
  totalCents: number;
  shippingAddress?: Prisma.JsonValue;
  user: { name: string; email: string };
  items: Array<{ productName: string; quantity: number; unitPriceCents: number }>;
  coupon?: { code: string } | null;
}

export function renderInvoice(order: InvoiceOrder, includeRawProductName = false): string {
  const rows = order.items.map((item) => `<tr><td>${includeRawProductName ? item.productName : escapeHtml(item.productName)}</td><td>${item.quantity}</td><td>${formatMoney(item.unitPriceCents)}</td><td>${formatMoney(item.unitPriceCents * item.quantity)}</td></tr>`).join('');
  const address = order.shippingAddress && typeof order.shippingAddress === 'object' && !Array.isArray(order.shippingAddress)
    ? order.shippingAddress as unknown as Record<string, unknown>
    : null;
  const addressHtml = address ? `<p>Ship to: ${escapeHtml(address.fullName)}, ${escapeHtml(address.line1)}${address.line2 ? `, ${escapeHtml(address.line2)}` : ''}, ${escapeHtml(address.city)}, ${escapeHtml(address.state)} ${escapeHtml(address.postalCode)}, ${escapeHtml(address.country)}</p>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Invoice ${escapeHtml(order.orderNumber)}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;color:#17202a}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px;border-bottom:1px solid #ddd}th{background:#f3f4f6}.total{font-size:1.2rem;font-weight:bold}</style></head><body><h1>Indian Bazaar Invoice</h1><p><strong>${escapeHtml(order.orderNumber)}</strong><br>${order.createdAt.toISOString()} · ${escapeHtml(order.status)}</p>${addressHtml}<p>Billed to: ${escapeHtml(order.user.name)} (${escapeHtml(order.user.email)})</p><table><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><p>Subtotal: ${formatMoney(order.subtotalCents)}<br>Discount: -${formatMoney(order.discountCents)}${order.coupon ? ` (${escapeHtml(order.coupon.code)})` : ''}<br>Shipping: ${formatMoney(order.shippingCents ?? 0)}<br><span class="total">Total: ${formatMoney(order.totalCents)}</span></p><p>Fictional demonstration order. No payment was charged.</p></body></html>`;
}
