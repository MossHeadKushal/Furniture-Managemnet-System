import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { uploadMultipleImages } from '../../middleware/upload.js';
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

router.post(
  '/:id/image',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  uploadMultipleImages('image', 1),
  categoriesController.uploadCategoryImage
);

export default router;
