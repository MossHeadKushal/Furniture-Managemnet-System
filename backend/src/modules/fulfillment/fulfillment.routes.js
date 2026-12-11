import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as fulfillmentController from './fulfillment.controller.js';
import {
  createCustomFurnitureSchema,
  createReturnRequestSchema,
  registerWarrantySchema,
  reviewReturnRequestSchema,
  scheduleInstallationSchema,
  updateCustomProductionSchema,
  updateInstallationSchema,
} from './fulfillment.schema.js';

const router = Router();

router.use(authenticateToken);

// Installations
router.get('/installations', fulfillmentController.getInstallations);
router.post(
  '/installations',
  authorizeRoles('admin', 'staff'),
  validateBody(scheduleInstallationSchema),
  fulfillmentController.scheduleInstallation
);
router.patch(
  '/installations/:id',
  authorizeRoles('admin', 'staff'),
  validateBody(updateInstallationSchema),
  fulfillmentController.updateInstallation
);

// Custom / Made-to-Order Furniture
router.get('/custom-orders', fulfillmentController.getCustomOrders);
router.post(
  '/custom-orders',
  validateBody(createCustomFurnitureSchema),
  fulfillmentController.createCustomOrder
);
router.patch(
  '/custom-orders/:id',
  authorizeRoles('admin', 'staff'),
  validateBody(updateCustomProductionSchema),
  fulfillmentController.updateCustomOrder
);

// Warranties
router.get('/warranties', fulfillmentController.getWarranties);
router.post('/warranties', validateBody(registerWarrantySchema), fulfillmentController.registerWarranty);

// Return Requests
router.get('/returns', fulfillmentController.getReturns);
router.post('/returns', validateBody(createReturnRequestSchema), fulfillmentController.createReturn);
router.patch(
  '/returns/:id',
  authorizeRoles('admin', 'staff'),
  validateBody(reviewReturnRequestSchema),
  fulfillmentController.reviewReturn
);

export default router;
