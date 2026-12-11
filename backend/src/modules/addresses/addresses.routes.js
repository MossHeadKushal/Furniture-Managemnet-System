import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as addressesController from './addresses.controller.js';
import { addressSchema } from './addresses.schema.js';

const router = Router();

router.use(authenticateToken);

router.get('/', addressesController.getAddresses);
router.post('/', validateBody(addressSchema), addressesController.createAddress);
router.put('/:id', validateBody(addressSchema), addressesController.updateAddress);
router.delete('/:id', addressesController.deleteAddress);

export default router;
