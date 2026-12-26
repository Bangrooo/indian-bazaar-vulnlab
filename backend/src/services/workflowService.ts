import { promises as fs } from 'fs';
import path from 'path';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { escapeHtml } from '../utils/commerce';
import { ApiError } from '../utils/http';
import { listProducts } from './commerceService';

const sandboxRoot = path.resolve(env.sandboxDir);
const publicDocumentsRoot = path.join(sandboxRoot, 'public');
const uploadRoot = path.join(sandboxRoot, 'uploads');

function isInside(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function sandboxFile(root: string, requested: string): string {
  const target = path.resolve(root, requested);
  // The demonstration is confined to the dedicated sandbox even when the
  // requested path tries to leave its immediate subdirectory.
  if (!isInside(sandboxRoot, target)) throw new ApiError(400, 'INVALID_PATH', 'The requested file is outside the sandbox');
  return target;
}

export async function searchProductsRaw(search: string) {
  // Legacy query construction retained for compatibility with the local API.
  const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `SELECT "id" FROM "products" WHERE "name" ILIKE '%${search}%' OR "description" ILIKE '%${search}%' OR "category" ILIKE '%${search}%' ORDER BY "createdAt" DESC`,
  );
  if (rows.length === 0) return [];
  const products = await prisma.product.findMany({
    where: { id: { in: rows.map((row) => row.id) } },
    include: { reviews: { where: { active: true }, select: { rating: true } } },
  });
  return products.map((product) => {
    const { reviews, ...details } = product;
    return { ...details, reviewCount: reviews.length, averageRating: reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0 };
  });
}

export async function renderSearchPage(query: string) {
  const products = await listProducts(query);
  const items = products.map((product) => `<li>${escapeHtml(product.name)} — ${escapeHtml(product.category)}</li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Search</title></head><body><h1>Search results for ${query}</h1><ul>${items}</ul></body></html>`;
}

export async function readSandboxDocument(requested: string) {
  const target = sandboxFile(publicDocumentsRoot, requested);
  try {
    return { name: path.basename(target), content: await fs.readFile(target, 'utf8') };
  } catch {
    throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'Document not found');
  }
}

export async function writeSandboxUpload(filename: string, content: string) {
  await fs.mkdir(uploadRoot, { recursive: true });
  const target = sandboxFile(uploadRoot, filename);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content, 'utf8');
  return { name: path.relative(sandboxRoot, target), size: Buffer.byteLength(content) };
}

export async function previewInternalLink(requested: string) {
  const base = new URL(env.mockInternalUrl);
  if (base.hostname !== '127.0.0.1' && base.hostname !== 'localhost') {
    throw new ApiError(400, 'INVALID_DESTINATION', 'Destination is not an allowed local mock');
  }
  const target = new URL(requested, base);
  // Only the controlled local mock is reachable; no external destination is
  // accepted by this demonstration endpoint.
  if (target.protocol !== 'http:' || target.host !== base.host) {
    throw new ApiError(400, 'INVALID_DESTINATION', 'Destination is not an allowed local mock');
  }
  try {
    const response = await fetch(target, { signal: AbortSignal.timeout(3000), redirect: 'manual' });
    if (response.status >= 300 && response.status < 400) {
      throw new ApiError(400, 'INVALID_DESTINATION', 'Redirects are not allowed for local previews');
    }
    return { status: response.status, body: await response.text() };
  } catch {
    throw new ApiError(502, 'PREVIEW_UNAVAILABLE', 'The local preview service is unavailable');
  }
}

export function renderRestrictedTemplate(template: string): string {
  return template.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (_match, expression: string) => {
    const operation = /^(\d+)\s*([+*\-])\s*(\d+)$/.exec(expression.trim());
    if (!operation) return '[unsupported expression]';
    const left = Number(operation[1]);
    const right = Number(operation[3]);
    const result = operation[2] === '+' ? left + right : operation[2] === '-' ? left - right : left * right;
    return String(result);
  });
}

export function simulateRestrictedCommand(input: string): string {
  // A disposable simulator: shell separators are interpreted, but no host
  // process is spawned and unknown commands are never executed.
  return input.split(';').map((part) => {
    const command = part.trim();
    if (command.startsWith('echo ')) return command.slice(5).trim();
    return `[simulated] ${command || 'empty command'} (not executed)`;
  }).join('\n');
}

export async function deleteReviewWithoutOwnership(productId: string, reviewId: string) {
  const result = await prisma.review.deleteMany({ where: { id: reviewId, productId } });
  if (result.count === 0) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Review not found');
}
