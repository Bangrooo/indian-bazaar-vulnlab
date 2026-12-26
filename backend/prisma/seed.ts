import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();

const accounts = [
  { email: 'admin@northstar.test', name: 'Store Administrator', password: 'Admin123!Demo', role: Role.ADMIN, legacyEmail: 'admin@vulnlab.local' },
  { email: 'user@northstar.test', name: 'Alex Morgan', password: 'User123!Demo', role: Role.USER, legacyEmail: 'user@vulnlab.local' },
  { email: 'other@northstar.test', name: 'Jamie Lee', password: 'Other123!Demo', role: Role.USER, legacyEmail: 'other@vulnlab.local' },
] as const;

// Prices use INR minor units: 100 paise equals one Indian rupee.
const products = [
  { name: 'Indian Basmati Rice', slug: 'indian-basmati-rice', description: 'Premium long-grain Indian basmati rice, 5 kg, for everyday meals and special occasions.', category: 'Grains', priceCents: 64900, stock: 25, featured: true, imageUrl: '/products/basmati-rice.jpg' },
  { name: 'Indian Masala Chai', slug: 'indian-masala-chai', description: 'Assam tea blended with aromatic Indian spices, 250 g, for a classic daily brew.', category: 'Tea', priceCents: 17900, stock: 40, featured: true, imageUrl: '/products/masala-chai.jpg' },
  { name: 'Indian Turmeric Powder', slug: 'indian-turmeric-powder', description: 'Finely ground Indian turmeric, 200 g, a vibrant kitchen staple for curries and daily cooking.', category: 'Spices', priceCents: 8900, stock: 35, featured: false, imageUrl: '/products/turmeric-powder.jpg' },
  { name: 'Indian Cumin Seeds', slug: 'indian-cumin-seeds', description: 'Aromatic whole cumin seeds, 100 g, for tempering, curries, and homemade spice blends.', category: 'Spices', priceCents: 7900, stock: 30, featured: false, imageUrl: '/products/cumin-seeds.jpg' },
  { name: 'Green Cardamom Pods', slug: 'green-cardamom-pods', description: 'Fragrant Indian green cardamom pods, 50 g, for chai, desserts, and spice blends.', category: 'Spices', priceCents: 14900, stock: 22, featured: true, imageUrl: '/products/green-cardamom.jpg' },
  { name: 'Indian Cassia Cinnamon', slug: 'indian-cassia-cinnamon', description: 'Aromatic cassia cinnamon sticks, 100 g, used in Indian curries, teas, and baking.', category: 'Spices', priceCents: 11900, stock: 18, featured: false, imageUrl: '/products/cinnamon.jpg' },
  { name: 'Indian Whole Cloves', slug: 'indian-whole-cloves', description: 'Aromatic whole cloves, 50 g, for Indian curries, pickles, and warm drinks.', category: 'Spices', priceCents: 9900, stock: 28, featured: false, imageUrl: '/products/cloves.jpg' },
  { name: 'Traditional Mango Pickle', slug: 'traditional-mango-pickle', description: 'Tangy Indian mango pickle, 200 g, prepared with mustard oil and traditional spices.', category: 'Pickles', priceCents: 24900, stock: 16, featured: true, imageUrl: '/products/mango-pickle.jpg' },
  { name: 'Indian Handloom Cotton Saree', slug: 'indian-handloom-cotton-saree', description: 'A lightweight handwoven cotton saree from India for everyday and festive wear.', category: 'Handloom', priceCents: 129900, stock: 8, featured: true, imageUrl: '/products/handloom-saree.jpg' },
  { name: 'Indian Garam Masala', slug: 'indian-garam-masala', description: 'A fragrant Indian garam masala blend, 100 g, for curries, rice, and vegetable dishes.', category: 'Spices', priceCents: 13900, stock: 24, featured: false, imageUrl: '/products/garam-masala.jpg' },
] as const;

// Remove the previous generic demo catalogue without touching custom products.
const legacyProductSlugs = [
  'everyday-canvas-tote', 'ceramic-pour-over-set', 'wireless-headphones',
  'linen-throw-blanket', 'minimal-desk-lamp', 'insulated-water-bottle',
  'lab-notebook', 'security-sticker-pack', 'network-cable', 'vulnlab-cap',
];
const previousSampleOrderNumbers = ['NS-1001', 'NS-1002'];

async function ensureAddress(userId: string, type: 'SHIPPING' | 'BILLING') {
  const existing = await prisma.address.findFirst({ where: { userId, type, label: 'Home' } });
  const data = {
    type,
    label: 'Home',
    fullName: 'Alex Morgan',
    line1: '12 Bazaar Lane',
    line2: 'Mandal',
    city: 'New Delhi',
    state: 'Delhi',
    postalCode: '110001',
    country: 'IN',
    isDefault: true,
  };
  if (existing) return prisma.address.update({ where: { id: existing.id }, data });
  return prisma.address.create({ data: { ...data, userId } });
}

async function ensureOrder(orderNumber: string, email: string, productSlug: string, quantity: number, status: 'PAID' | 'SHIPPED') {
  const existing = await prisma.order.findUnique({ where: { orderNumber } });
  if (existing) return existing;
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  const product = await prisma.product.findUniqueOrThrow({ where: { slug: productSlug } });
  const subtotalCents = product.priceCents * quantity;
  const address = {
    fullName: user.name,
    line1: '12 Bazaar Lane',
    line2: 'Mandal',
    city: 'New Delhi',
    state: 'Delhi',
    postalCode: '110001',
    country: 'IN',
  };
  return prisma.order.create({
    data: {
      orderNumber,
      userId: user.id,
      status,
      subtotalCents,
      discountCents: 0,
      shippingCents: 0,
      totalCents: subtotalCents,
      shippingAddress: address,
      billingAddress: address,
      items: { create: [{ productId: product.id, productName: product.name, unitPriceCents: product.priceCents, quantity }] },
      payment: { create: { provider: 'SIMULATED', status: 'PAID', reference: `SIM-${orderNumber}`, amountCents: subtotalCents } },
    },
    include: { items: true, payment: true },
  });
}

async function removeLegacyCatalog(): Promise<void> {
  const legacyProducts = await prisma.product.findMany({
    where: { slug: { in: legacyProductSlugs } },
    select: { id: true },
  });
  const ids = legacyProducts.map((product) => product.id);
  if (ids.length === 0) return;

  // Preserve order snapshots while removing dependent catalog records safely.
  await prisma.cartItem.deleteMany({ where: { productId: { in: ids } } });
  await prisma.wishlistItem.deleteMany({ where: { productId: { in: ids } } });
  await prisma.review.deleteMany({ where: { productId: { in: ids } } });
  await prisma.orderItem.updateMany({ where: { productId: { in: ids } }, data: { productId: null } });
  await prisma.product.deleteMany({ where: { id: { in: ids } } });
}

async function main(): Promise<void> {
  await prisma.order.deleteMany({ where: { orderNumber: { in: previousSampleOrderNumbers } } });
  await removeLegacyCatalog();

  for (const account of accounts) {
    const legacy = await prisma.user.findUnique({ where: { email: account.legacyEmail } });
    const current = await prisma.user.findUnique({ where: { email: account.email } });
    if (legacy && !current) {
      await prisma.user.update({ where: { id: legacy.id }, data: { email: account.email } });
    }
  }

  for (const account of accounts) {
    await prisma.user.upsert({
      where: { email: account.email },
      update: { name: account.name, role: account.role, passwordHash: await hashPassword(account.password) },
      create: { email: account.email, name: account.name, role: account.role, passwordHash: await hashPassword(account.password) },
    });
  }

  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: product,
      create: product,
    });
  }

  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: { percentOff: 10, active: true, expiresAt: null, usageLimit: 1, useCount: 0 },
    create: { code: 'WELCOME10', percentOff: 10, active: true, expiresAt: null, usageLimit: 1, useCount: 0 },
  });

  const user = await prisma.user.findUniqueOrThrow({ where: { email: 'user@northstar.test' } });
  const other = await prisma.user.findUniqueOrThrow({ where: { email: 'other@northstar.test' } });
  await ensureAddress(user.id, 'SHIPPING');
  await ensureAddress(user.id, 'BILLING');
  await ensureAddress(other.id, 'SHIPPING');

  const rice = await prisma.product.findUniqueOrThrow({ where: { slug: 'indian-basmati-rice' } });
  const chai = await prisma.product.findUniqueOrThrow({ where: { slug: 'indian-masala-chai' } });
  await prisma.review.upsert({
    where: { userId_productId: { userId: user.id, productId: rice.id } },
    update: { rating: 5, comment: 'Fragrant, long-grain rice with a lovely texture.', active: true },
    create: { userId: user.id, productId: rice.id, rating: 5, comment: 'Fragrant, long-grain rice with a lovely texture.', active: true },
  });
  await prisma.review.upsert({
    where: { userId_productId: { userId: other.id, productId: chai.id } },
    update: { rating: 4, comment: 'Aromatic masala chai with a warm spice blend.', active: true },
    create: { userId: other.id, productId: chai.id, rating: 4, comment: 'Aromatic masala chai with a warm spice blend.', active: true },
  });

  await ensureOrder('IB-1001', 'user@northstar.test', 'indian-basmati-rice', 1, 'PAID');
  await ensureOrder('IB-1002', 'other@northstar.test', 'indian-masala-chai', 2, 'SHIPPED');

  console.log(`Seeded ${accounts.length} fictional accounts, ${products.length} Indian products, reviews, addresses, and sample orders.`);
}

main()
  .catch((error: Error) => {
    console.error('Indian Bazaar seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
