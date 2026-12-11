import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as productsController from './products.controller.js';
import { updateVariantSchema } from './products.schema.js';

const router = Router();

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(updateVariantSchema),
  productsController.updateVariant
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  productsController.deleteVariant
);

export default router;
