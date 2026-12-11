import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as suppliersController from './suppliers.controller.js';
import { createSupplierSchema, updateSupplierSchema } from './suppliers.schema.js';

const router = Router();

router.use(authenticateToken, authorizeRoles('admin', 'staff'));

router.get('/', suppliersController.getSuppliers);
router.get('/:id', suppliersController.getSupplier);
router.post('/', validateBody(createSupplierSchema), suppliersController.createSupplier);
router.put('/:id', validateBody(updateSupplierSchema), suppliersController.updateSupplier);

export default router;
