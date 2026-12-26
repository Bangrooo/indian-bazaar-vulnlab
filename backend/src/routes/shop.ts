import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getCatalog, getProductDetails, createProductReview, listProductReviews } from '../services/catalogService';
import { listCategories, listCoupons, listOrders, getOrderForUser, getCart, addCartItem, updateCartItem, removeCartItem, checkout, quoteCheckout, renderInvoice } from '../services/commerceService';
import { listAddresses, createAddress, updateAddress, deleteAddress, listWishlist, addWishlistItem, removeWishlistItem, submitContact } from '../services/accountService';
import { asyncHandler } from '../utils/asyncHandler';
import {
  addressSchema,
  cartItemSchema,
  cartQuantitySchema,
  checkoutSchema,
  contactSchema,
  parseBody,
  quoteSchema,
  reviewSchema,
  wishlistSchema,
} from '../validation/commerce';

const router = Router();

router.get('/products', asyncHandler(async (req, res) => {
  const products = await getCatalog({
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    featured: req.query.featured === 'true' ? true : undefined,
    sort: ['newest', 'price-asc', 'price-desc', 'name'].includes(String(req.query.sort)) ? req.query.sort as 'newest' | 'price-asc' | 'price-desc' | 'name' : 'newest',
    minPriceCents: req.query.minPrice ? Math.round(Number(req.query.minPrice) * 100) : undefined,
    maxPriceCents: req.query.maxPrice ? Math.round(Number(req.query.maxPrice) * 100) : undefined,
  });
  res.json({ products: products.map((product) => {
    const { reviews, ...details } = product;
    return { ...details, reviewCount: reviews.length, averageRating: reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0 };
  }) });
}));

router.get('/categories', asyncHandler(async (_req, res) => {
  res.json({ categories: (await listCategories()).map((item) => item.category) });
}));

router.get('/products/:idOrSlug/reviews', asyncHandler(async (req, res) => {
  const product = await getProductDetails(req.params.idOrSlug);
  res.json({ reviews: await listProductReviews(product.product.id) });
}));

router.post('/products/:idOrSlug/reviews', requireAuth, asyncHandler(async (req, res) => {
  const input = parseBody(reviewSchema, req.body);
  const product = await getProductDetails(req.params.idOrSlug);
  const review = await createProductReview(req.auth!.user.id, product.product.id, input);
  res.status(201).json({ review });
}));

router.get('/products/:idOrSlug', asyncHandler(async (req, res) => {
  res.json(await getProductDetails(req.params.idOrSlug));
}));

router.get('/coupons', asyncHandler(async (_req, res) => {
  res.json({ coupons: await listCoupons() });
}));

router.post('/contact', asyncHandler(async (req, res) => {
  const input = parseBody(contactSchema, req.body);
  const message = await submitContact(input);
  res.status(201).json({ message: { id: message.id, createdAt: message.createdAt }, notice: 'Thanks. Your message has been received.' });
}));

router.use(['/cart', '/checkout', '/orders', '/addresses', '/wishlist'], requireAuth);

router.get('/cart', asyncHandler(async (req, res) => res.json(await getCart(req.auth!.user.id))));
router.post('/cart/items', asyncHandler(async (req, res) => {
  const input = parseBody(cartItemSchema, req.body);
  res.status(201).json({ item: await addCartItem(req.auth!.user.id, input.productId, input.quantity) });
}));
router.patch('/cart/items/:productId', asyncHandler(async (req, res) => {
  const input = parseBody(cartQuantitySchema, req.body);
  await updateCartItem(req.auth!.user.id, req.params.productId, input.quantity);
  res.json(await getCart(req.auth!.user.id));
}));
router.delete('/cart/items/:productId', asyncHandler(async (req, res) => {
  await removeCartItem(req.auth!.user.id, req.params.productId);
  res.json(await getCart(req.auth!.user.id));
}));

router.get('/addresses', asyncHandler(async (req, res) => res.json({ addresses: await listAddresses(req.auth!.user.id) })));
router.post('/addresses', asyncHandler(async (req, res) => {
  res.status(201).json({ address: await createAddress(req.auth!.user.id, parseBody(addressSchema, req.body)) });
}));
router.patch('/addresses/:id', asyncHandler(async (req, res) => {
  res.json({ address: await updateAddress(req.auth!.user.id, req.params.id, parseBody(addressSchema, req.body)) });
}));
router.delete('/addresses/:id', asyncHandler(async (req, res) => {
  await deleteAddress(req.auth!.user.id, req.params.id);
  res.status(204).end();
}));

router.get('/wishlist', asyncHandler(async (req, res) => res.json({ items: await listWishlist(req.auth!.user.id) })));
router.post('/wishlist', asyncHandler(async (req, res) => {
  const input = parseBody(wishlistSchema, req.body);
  res.status(201).json({ item: await addWishlistItem(req.auth!.user.id, input.productId) });
}));
router.delete('/wishlist/:productId', asyncHandler(async (req, res) => {
  await removeWishlistItem(req.auth!.user.id, req.params.productId);
  res.status(204).end();
}));

router.post('/checkout/quote', asyncHandler(async (req, res) => {
  const input = parseBody(quoteSchema, req.body ?? {});
  res.json(await quoteCheckout(req.auth!.user.id, input.couponCode));
}));

router.post('/checkout', asyncHandler(async (req, res) => {
  const input = parseBody(checkoutSchema, req.body ?? {});
  res.status(201).json({ order: await checkout(req.auth!.user.id, input) });
}));
router.get('/orders', asyncHandler(async (req, res) => res.json({ orders: await listOrders(req.auth!.user) })));
router.get('/orders/:id/invoice', asyncHandler(async (req, res) => {
  res.type('html').send(renderInvoice(await getOrderForUser(req.params.id, req.auth!.user), true));
}));
router.get('/orders/:id', asyncHandler(async (req, res) => res.json({ order: await getOrderForUser(req.params.id, req.auth!.user, false) })));

export default router;
