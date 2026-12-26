import { z } from 'zod';
import { ApiError } from '../utils/http';

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid request body', {
      issues: result.error.issues.map((issue) => ({ path: issue.path, message: issue.message })),
    });
  }
  return result.data;
}

const id = z.string().trim().min(1).max(100);
const quantity = z.coerce.number().int().min(1).max(100);

export const cartItemSchema = z.object({ productId: id, quantity }).strict();
export const cartQuantitySchema = z.object({ quantity }).strict();

const addressDetailsSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(20),
  country: z.string().trim().min(2).max(100).default('US'),
}).strict();

export const addressSchema = addressDetailsSchema.extend({
  label: z.string().trim().min(1).max(60).optional().default('Home'),
  type: z.enum(['SHIPPING', 'BILLING']).optional().default('SHIPPING'),
  isDefault: z.boolean().optional().default(false),
}).strict();

export const quoteSchema = z.object({
  couponCode: z.string().trim().min(3).max(50).optional(),
}).strict();

export const checkoutSchema = z.object({
  couponCode: z.string().trim().min(3).max(50).optional(),
  shippingAddress: addressDetailsSchema,
  billingAddress: addressDetailsSchema,
  paymentMethod: z.literal('SIMULATED').optional().default('SIMULATED'),
}).strict();

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(2000),
}).strict();

export const wishlistSchema = z.object({ productId: id }).strict();

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().max(254).email(),
  message: z.string().trim().min(10).max(5000),
}).strict();

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120).optional(),
  description: z.string().trim().min(1).max(2000),
  category: z.string().trim().min(1).max(80),
  priceCents: z.coerce.number().int().min(0).max(100_000_000),
  stock: z.coerce.number().int().min(0).max(1_000_000),
  featured: z.boolean().optional().default(false),
  imageUrl: z.string().trim().max(500).optional().nullable(),
}).strict();

export const roleSchema = z.object({ role: z.enum(['USER', 'ADMIN']) }).strict();
export const orderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
}).strict();
export const couponInputSchema = z.object({
  code: z.string().trim().min(3).max(50).regex(/^[A-Z0-9_-]+$/),
  percentOff: z.coerce.number().int().min(1).max(100),
  active: z.boolean().optional().default(true),
  expiresAt: z.string().datetime().optional().nullable(),
  usageLimit: z.coerce.number().int().min(1).max(1_000_000).optional().nullable(),
}).strict();
export const couponUpdateSchema = couponInputSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'Provide at least one coupon field',
);

export const reviewUpdateSchema = z.object({
  active: z.boolean(),
}).strict();

export const uploadSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  content: z.string().max(100_000),
}).strict();

export const previewSchema = z.object({
  url: z.string().trim().min(1).max(2000),
}).strict();

export const templateSchema = z.object({
  template: z.string().min(1).max(5000),
}).strict();

export const commandSchema = z.object({
  input: z.string().min(1).max(1000),
}).strict();
