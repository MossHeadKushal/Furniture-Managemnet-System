import { Router } from 'express';
import {
  authenticateToken,
  authorizeRoles,
  optionalAuthenticateToken,
} from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as pricingController from './pricing.controller.js';
import { createPricingRuleSchema, updatePricingRuleSchema } from './pricing.schema.js';

const router = Router();

router.get('/:variantId', optionalAuthenticateToken, pricingController.getPricing);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(createPricingRuleSchema),
  pricingController.createPricing
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(updatePricingRuleSchema),
  pricingController.updatePricing
);

export default router;
