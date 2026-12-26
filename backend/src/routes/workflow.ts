import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getProduct } from '../services/commerceService';
import {
  deleteReviewWithoutOwnership,
  readSandboxDocument,
  renderRestrictedTemplate,
  renderSearchPage,
  previewInternalLink,
  searchProductsRaw,
  simulateRestrictedCommand,
  writeSandboxUpload,
} from '../services/workflowService';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/http';
import { commandSchema, parseBody, previewSchema, templateSchema, uploadSchema } from '../validation/commerce';

const router = Router();

router.get('/products/search', asyncHandler(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  if (!search) throw new ApiError(400, 'SEARCH_REQUIRED', 'Search text is required');
  res.json({ products: await searchProductsRaw(search) });
}));

router.get('/search', asyncHandler(async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q : '';
  res.type('html').send(await renderSearchPage(query));
}));

router.get('/documents', asyncHandler(async (req, res) => {
  const requested = typeof req.query.path === 'string' ? req.query.path : '';
  if (!requested) throw new ApiError(400, 'PATH_REQUIRED', 'A document path is required');
  res.json(await readSandboxDocument(requested));
}));

router.post('/uploads', asyncHandler(async (req, res) => {
  const input = parseBody(uploadSchema, req.body);
  res.status(201).json({ file: await writeSandboxUpload(input.filename, input.content) });
}));

router.post('/previews', asyncHandler(async (req, res) => {
  const input = parseBody(previewSchema, req.body);
  res.json(await previewInternalLink(input.url));
}));

router.post('/templates/render', asyncHandler(async (req, res) => {
  const input = parseBody(templateSchema, req.body);
  res.json({ rendered: renderRestrictedTemplate(input.template) });
}));

router.post('/tools/note', asyncHandler(async (req, res) => {
  const input = parseBody(commandSchema, req.body);
  res.json({ output: simulateRestrictedCommand(input.input) });
}));

// Legacy review-management compatibility route. The admin moderation route
// uses the separate guarded administration API.
router.delete('/products/:idOrSlug/reviews/:reviewId', requireAuth, asyncHandler(async (req, res) => {
  const product = await getProduct(req.params.idOrSlug);
  await deleteReviewWithoutOwnership(product.id, req.params.reviewId);
  res.status(204).end();
}));

export default router;
