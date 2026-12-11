import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as cartController from './cart.controller.js';
import { addCartItemSchema, updateCartItemSchema } from './cart.schema.js';

const router = Router();

router.use(authenticateToken);

router.get('/', cartController.getCart);
router.post('/items', validateBody(addCartItemSchema), cartController.addItem);
router.patch('/items/:itemId', validateBody(updateCartItemSchema), cartController.updateItem);
router.delete('/items/:itemId', cartController.removeItem);
router.delete('/', cartController.clear);

export default router;
