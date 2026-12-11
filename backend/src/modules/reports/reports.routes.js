import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import * as reportsController from './reports.controller.js';

const router = Router();

router.use(authenticateToken, authorizeRoles('admin', 'staff'));

router.get('/overview', reportsController.getOverview);
router.get('/sales', reportsController.getSales);
router.get('/inventory', reportsController.getInventory);
router.get('/customers', reportsController.getCustomers);
router.get('/orders', reportsController.getOrders);

export default router;
