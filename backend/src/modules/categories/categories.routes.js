import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as categoriesController from './categories.controller.js';
import { createCategorySchema, updateCategorySchema } from './categories.schema.js';

const router = Router();

router.get('/', categoriesController.getCategories);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(createCategorySchema),
  categoriesController.createCategory
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(updateCategorySchema),
  categoriesController.updateCategory
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  categoriesController.deleteCategory
);

export default router;
