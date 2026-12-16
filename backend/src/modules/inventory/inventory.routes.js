import { Router } from 'express';
import {
  authenticateToken,
  authorizeRoles,
  optionalAuthenticateToken,
} from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as inventoryController from './inventory.controller.js';
import { adjustInventorySchema, setStockSchema, transferInventorySchema } from './inventory.schema.js';

const router = Router();

router.get(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  inventoryController.getInventory
);

router.get(
  '/simple',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  inventoryController.getSimpleInventory
);

router.get(
  '/movements',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  inventoryController.getMovements
);

router.get('/:variantId', optionalAuthenticateToken, inventoryController.getVariantInventory);

router.post(
  '/set-stock',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(setStockSchema),
  inventoryController.setStock
);

router.post(
  '/adjust',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(adjustInventorySchema),
  inventoryController.adjust
);

router.post(
  '/transfer',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(transferInventorySchema),
  inventoryController.transfer
);

export default router;
