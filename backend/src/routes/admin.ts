import { OrderStatus, Role } from '@prisma/client';
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import {
  createCoupon,
  createProduct,
  deleteCoupon,
  deleteProduct,
  getStats,
  listAllCoupons,
  listOrders,
  listReviews,
  listUsers,
  updateCoupon,
  updateOrderStatus,
  updateProduct,
  updateUserRole,
  setReviewActive,
} from '../services/adminService';
import { listProducts } from '../services/commerceService';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/http';
import {
  couponInputSchema,
  couponUpdateSchema,
  orderStatusSchema,
  parseBody,
  productInputSchema,
  reviewUpdateSchema,
  roleSchema,
} from '../validation/commerce';

const router = Router();
router.use(requireAuth, requireRole(Role.ADMIN));

router.get('/stats', asyncHandler(async (_req, res) => {
  res.json(await getStats());
}));

router.get('/users', asyncHandler(async (_req, res) => {
  res.json({ users: await listUsers() });
}));

router.patch('/users/:id', asyncHandler(async (req, res) => {
  const input = parseBody(roleSchema, req.body);
  res.json({ user: await updateUserRole(req.params.id, input.role, req.auth!.user.id) });
}));

router.get('/products', asyncHandler(async (_req, res) => {
  res.json({ products: await listProducts() });
}));

router.post('/products', asyncHandler(async (req, res) => {
  const input = parseBody(productInputSchema, req.body);
  res.status(201).json({ product: await createProduct(input) });
}));

router.patch('/products/:id', asyncHandler(async (req, res) => {
  const input = parseBody(productInputSchema.partial(), req.body);
  res.json({ product: await updateProduct(req.params.id, input) });
}));

router.delete('/products/:id', asyncHandler(async (req, res) => {
  await deleteProduct(req.params.id);
  res.status(204).end();
}));

router.get('/orders', asyncHandler(async (_req, res) => {
  res.json({ orders: await listOrders() });
}));

router.patch('/orders/:id', asyncHandler(async (req, res) => {
  const input = parseBody(orderStatusSchema, req.body);
  res.json({ order: await updateOrderStatus(req.params.id, input.status as OrderStatus) });
}));

router.get('/coupons', asyncHandler(async (_req, res) => {
  res.json({ coupons: await listAllCoupons() });
}));

router.post('/coupons', asyncHandler(async (req, res) => {
  const input = parseBody(couponInputSchema, req.body);
  res.status(201).json({ coupon: await createCoupon(input) });
}));

router.patch('/coupons/:id', asyncHandler(async (req, res) => {
  const input = parseBody(couponUpdateSchema, req.body);
  res.json({ coupon: await updateCoupon(req.params.id, input) });
}));

router.delete('/coupons/:id', asyncHandler(async (req, res) => {
  await deleteCoupon(req.params.id);
  res.status(204).end();
}));

router.get('/reviews', asyncHandler(async (_req, res) => {
  res.json({ reviews: await listReviews() });
}));

router.patch('/reviews/:id', asyncHandler(async (req, res) => {
  const input = parseBody(reviewUpdateSchema, req.body);
  res.json({ review: await setReviewActive(req.params.id, input.active) });
}));

export default router;
