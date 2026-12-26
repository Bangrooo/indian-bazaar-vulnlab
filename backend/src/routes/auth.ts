import { Role } from '@prisma/client';
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import {
  changePassword,
  getProfile,
  listUsers,
  login,
  loginWithToken,
  logout,
  register,
  updateProfile,
} from '../services/authService';
import { asyncHandler } from '../utils/asyncHandler';
import { setSessionCookie } from '../utils/cookies';
import {
  changePasswordSchema,
  loginSchema,
  parseBody,
  registerSchema,
  tokenLoginSchema,
  updateProfileSchema,
} from '../validation/auth';

const router = Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const input = parseBody(registerSchema, req.body);
    const result = await register(input);
    setSessionCookie(res, result.token);
    res.status(201).json(result);
  }),
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const input = parseBody(loginSchema, req.body);
    const result = await login(input);
    setSessionCookie(res, result.token);
    res.json(result);
  }),
);

router.post(
  '/token',
  asyncHandler(async (req, res) => {
    const input = parseBody(tokenLoginSchema, req.body);
    const result = await loginWithToken(input.token);
    setSessionCookie(res, result.token);
    res.json(result);
  }),
);

router.post(
  '/logout',
  requireAuth,
  asyncHandler(async (req, res) => {
    await logout(req.auth!.sessionId);
    res.status(204).end();
  }),
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await getProfile(req.auth!.user.id);
    res.json({ user });
  }),
);

router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const input = parseBody(updateProfileSchema, req.body);
    const user = await updateProfile(req.auth!.user.id, input);
    res.json({ user });
  }),
);

router.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const input = parseBody(changePasswordSchema, req.body);
    await changePassword(
      req.auth!.user.id,
      input.currentPassword,
      input.newPassword,
    );
    res.json({ message: 'Password updated. All sessions have been revoked.' });
  }),
);

router.get(
  '/admin/users',
  requireAuth,
  requireRole(Role.ADMIN),
  asyncHandler(async (_req, res) => {
    res.json({ users: await listUsers() });
  }),
);

export default router;
