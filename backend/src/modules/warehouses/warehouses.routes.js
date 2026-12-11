import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as warehousesController from './warehouses.controller.js';
import { createWarehouseSchema, updateWarehouseSchema } from './warehouses.schema.js';

const router = Router();

router.use(authenticateToken, authorizeRoles('admin', 'staff'));

router.get('/', warehousesController.getWarehouses);
router.post('/', validateBody(createWarehouseSchema), warehousesController.createWarehouse);
router.put('/:id', validateBody(updateWarehouseSchema), warehousesController.updateWarehouse);

export default router;
