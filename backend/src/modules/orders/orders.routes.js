import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as ordersController from './orders.controller.js';
import { createOrderSchema } from './orders.schema.js';

const router = Router();

router.use(authenticateToken);

router.get('/', ordersController.getMyOrders);
router.get('/:id', ordersController.getOrder);
router.post('/', validateBody(createOrderSchema), ordersController.createOrder);

export default router;
