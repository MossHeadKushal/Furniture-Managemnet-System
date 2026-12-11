import crypto from 'node:crypto';
import { Router } from 'express';
import { env } from '../../config/env.js';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import * as paymentsController from './payments.controller.js';
import {
  confirmPaymentSchema,
  createPaymentSchema,
  createRefundSchema,
  providerCallbackSchema,
} from './payments.schema.js';

const router = Router();

const verifyWebhookSecret = (req, _res, next) => {
  const provided = req.headers['x-webhook-secret'];
  const expected = env.paymentWebhookSecret;
  if (!provided || !expected) {
    return next(new AppError('Missing webhook authentication secret', 401));
  }
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new AppError('Invalid webhook authentication secret', 401));
  }
  return next();
};

// Modular provider callback endpoint (signature-verified & idempotent)
router.post(
  '/callback/:provider',
  verifyWebhookSecret,
  validateBody(providerCallbackSchema),
  paymentsController.providerCallback
);

router.use(authenticateToken);

router.get('/', authorizeRoles('admin', 'staff'), paymentsController.getPayments);
router.post('/', validateBody(createPaymentSchema), paymentsController.createPayment);
router.post(
  '/:id/confirm',
  authorizeRoles('admin', 'staff'),
  validateBody(confirmPaymentSchema),
  paymentsController.confirmPayment
);
router.post(
  '/:id/refund',
  authorizeRoles('admin'),
  validateBody(createRefundSchema),
  paymentsController.refundPayment
);

export default router;
