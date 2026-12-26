import { z } from 'zod';
import { ApiError } from '../utils/http';

const name = z.string().trim().min(2).max(80);
const email = z
  .string()
  .trim()
  .max(254)
  .email()
  .transform((value) => value.toLowerCase());
const password = z
  .string()
  .min(8)
  .max(128)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

export const registerSchema = z
  .object({ name, email, password })
  .strict();

export const loginSchema = z
  .object({
    email,
    password: z.string().min(1).max(128),
  })
  .strict();

export const tokenLoginSchema = z.object({
  token: z.string().min(1).max(4096),
}).strict();

export const updateProfileSchema = z
  .object({
    name: name.optional(),
    email: email.optional(),
    role: z.enum(['USER', 'ADMIN']).optional(),
  })
  .strict()
  .refine(
    (value) => value.name !== undefined || value.email !== undefined || value.role !== undefined,
    'Provide a name or email to update',
  );

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: password,
  })
  .strict();

/** Parse and validate a request body without leaking stack traces. */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid request body', {
      issues: result.error.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    });
  }
  return result.data;
}
