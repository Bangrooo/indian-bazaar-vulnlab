import { prisma } from '../config/database';
import { escapeHtml } from '../utils/commerce';
import { getProduct, listProducts, type ProductQuery } from './commerceService';

export async function getCatalog(query: ProductQuery = {}) {
  return listProducts(query);
}

export async function getCatalogProduct(idOrSlug: string) {
  return getProduct(idOrSlug);
}

export async function listProductReviews(productId: string, includeInactive = false) {
  const product = await getProduct(productId);
  return prisma.review.findMany({
    where: { productId: product.id, ...(includeInactive ? {} : { active: true }) },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getReviewSummary(productId: string) {
  const product = await getProduct(productId);
  const summary = await prisma.review.aggregate({
    where: { productId: product.id, active: true },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return {
    average: summary._avg.rating ?? 0,
    count: summary._count._all,
  };
}

export async function createProductReview(
  userId: string,
  productId: string,
  input: { rating: number; comment: string },
) {
  const product = await getProduct(productId);
  const review = await prisma.review.upsert({
    where: { userId_productId: { userId, productId: product.id } },
    update: { rating: input.rating, comment: input.comment, active: true },
    create: { userId, productId: product.id, rating: input.rating, comment: input.comment },
    include: { user: { select: { id: true, name: true } } },
  });
  return review;
}

export function renderReviewsHtml(reviews: Array<{ comment: string; user: { name: string }; rating: number }>) {
  const items = reviews.map((review) => (
    `<article><strong>${escapeHtml(review.user.name)}</strong> · ${review.rating}/5<p>${escapeHtml(review.comment)}</p></article>`
  )).join('');
  return `<section class="reviews">${items || '<p>No reviews yet.</p>'}</section>`;
}

export function renderSearchHtml(query: string) {
  return `<section class="search-results"><h1>Search results</h1><p>Results for “${escapeHtml(query)}”</p></section>`;
}

export async function getProductDetails(idOrSlug: string) {
  const product = await getProduct(idOrSlug);
  const [reviews, summary] = await Promise.all([
    listProductReviews(product.id),
    getReviewSummary(product.id),
  ]);
  return { product, reviews, summary };
}
