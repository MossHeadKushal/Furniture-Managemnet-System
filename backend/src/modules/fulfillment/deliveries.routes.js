import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as fulfillmentController from './fulfillment.controller.js';
import { assignDeliverySchema, updateDeliveryStatusSchema } from './fulfillment.schema.js';

const router = Router();

router.use(authenticateToken, authorizeRoles('admin', 'staff'));

router.get('/', fulfillmentController.getDeliveries);
router.post('/', validateBody(assignDeliverySchema), fulfillmentController.assignDelivery);
router.patch(
  '/:id/status',
  validateBody(updateDeliveryStatusSchema),
  fulfillmentController.updateDeliveryStatus
);

export default router;
