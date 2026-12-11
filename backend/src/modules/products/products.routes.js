import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { uploadMultipleImages } from '../../middleware/upload.js';
import { validateBody } from '../../middleware/validate.js';
import * as productsController from './products.controller.js';
import {
  createProductSchema,
  updateImageSchema,
  updateProductSchema,
  variantInputSchema,
} from './products.schema.js';

const router = Router();

router.get('/', productsController.getProducts);
router.get('/:id', productsController.getProduct);
router.get('/:id/variants', productsController.getProductVariants);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(createProductSchema),
  productsController.createProduct
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(updateProductSchema),
  productsController.updateProduct
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  productsController.deleteProduct
);

router.post(
  '/:id/variants',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(variantInputSchema),
  productsController.createProductVariant
);

router.post(
  '/:id/images',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  uploadMultipleImages('images', 10),
  productsController.uploadProductImages
);

router.patch(
  '/:id/images/:imageId',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(updateImageSchema),
  productsController.updateProductImage
);

router.delete(
  '/:id/images/:imageId',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  productsController.deleteProductImage
);

export default router;
