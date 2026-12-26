import { Router } from 'express';
import adminRouter from './admin';
import authRouter from './auth';
import healthRouter from './health';
import shopRouter from './shop';
import workflowRouter from './workflow';

const router = Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/admin', adminRouter);
router.use(workflowRouter);

// Store routes are mounted at the API root so the frontend can use
// /products, /cart, /checkout, /orders, and /coupons directly.
router.use(shopRouter);

export default router;
