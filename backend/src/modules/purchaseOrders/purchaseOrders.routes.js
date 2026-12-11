import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as poController from './purchaseOrders.controller.js';
import {
  createPurchaseOrderSchema,
  receiveGoodsSchema,
  updatePoStatusSchema,
} from './purchaseOrders.schema.js';

const router = Router();

router.use(authenticateToken, authorizeRoles('admin', 'staff'));

router.get('/', poController.getPurchaseOrders);
router.get('/:id', poController.getPurchaseOrder);
router.post('/', validateBody(createPurchaseOrderSchema), poController.createPurchaseOrder);
router.patch('/:id/status', validateBody(updatePoStatusSchema), poController.updateStatus);
router.post('/:id/receive', validateBody(receiveGoodsSchema), poController.receiveGoods);

export default router;
