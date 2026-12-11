import { Router } from 'express';
import { authenticateToken, requireApprovedBusiness } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as b2bController from './b2b.controller.js';
import { requestQuotationSchema, respondQuotationSchema } from './b2b.schema.js';

const router = Router();

router.use(authenticateToken, requireApprovedBusiness);

router.get('/dashboard', b2bController.getDashboard);
router.get('/catalog', b2bController.getCatalog);
router.get('/orders', b2bController.getOrders);
router.get('/quotations', b2bController.listQuotations);
router.post('/quotations', validateBody(requestQuotationSchema), b2bController.createQuotation);
router.get('/quotations/:id', b2bController.getQuotation);
router.patch(
  '/quotations/:id/respond',
  validateBody(respondQuotationSchema),
  b2bController.respondQuotation
);

export default router;
