import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as b2bController from '../b2b/b2b.controller.js';
import * as fulfillmentController from '../fulfillment/fulfillment.controller.js';
import * as reportsController from '../reports/reports.controller.js';
import { z } from 'zod';
import {
  adminReviewQuotationSchema,
  convertQuotationSchema,
  updateBusinessCreditSchema,
} from '../b2b/b2b.schema.js';
import * as adminController from './admin.controller.js';
import { businessApprovalSchema } from './admin.schema.js';

const router = Router();

router.use(authenticateToken);

router.get('/businesses', authorizeRoles('admin', 'staff'), adminController.getBusinesses);
router.patch(
  '/business/:id/approval',
  authorizeRoles('admin'),
  validateBody(businessApprovalSchema),
  adminController.approveOrRejectBusiness
);
router.patch(
  '/business/:id/credit',
  authorizeRoles('admin'),
  validateBody(updateBusinessCreditSchema),
  b2bController.adminUpdateCredit
);
router.get(
  '/business/:id/credit-transactions',
  authorizeRoles('admin', 'staff'),
  b2bController.adminGetCreditTransactions
);
router.get('/customers', authorizeRoles('admin', 'staff'), adminController.getCustomers);

// Quotation management
router.get('/quotations', authorizeRoles('admin', 'staff'), b2bController.adminGetQuotations);
router.get('/quotations/:id', authorizeRoles('admin', 'staff'), b2bController.adminGetQuotation);
router.patch(
  '/quotations/:id',
  authorizeRoles('admin', 'staff'),
  validateBody(adminReviewQuotationSchema),
  b2bController.adminReviewQuotation
);
router.post(
  '/quotations/:id/convert',
  authorizeRoles('admin', 'staff'),
  validateBody(convertQuotationSchema),
  b2bController.adminConvertQuotation
);

// Admin Order Management
router.get('/orders', authorizeRoles('admin', 'staff'), fulfillmentController.adminGetOrders);
router.patch(
  '/orders/:id/status',
  authorizeRoles('admin', 'staff'),
  validateBody(
    z.object({
      orderStatus: z.enum([
        'pending',
        'confirmed',
        'processing',
        'shipped',
        'delivered',
        'cancelled',
      ]),
    })
  ),
  fulfillmentController.adminUpdateOrderStatus
);

// Staff, Roles, Audit Logs & Settings
router.get('/staff', authorizeRoles('admin', 'staff'), reportsController.getStaff);
router.post(
  '/staff',
  authorizeRoles('admin'),
  validateBody(
    z.object({
      fullName: z.string().trim().min(2).max(150),
      email: z.string().trim().email(),
      phone: z.string().trim().max(30).nullable().optional(),
      password: z.string().min(8).max(128),
      role: z.enum(['admin', 'staff']).default('staff'),
    })
  ),
  reportsController.createStaff
);
router.patch(
  '/staff/:id',
  authorizeRoles('admin'),
  validateBody(
    z.object({
      role: z.enum(['admin', 'staff']).optional(),
      isActive: z.boolean().optional(),
    })
  ),
  reportsController.updateStaff
);
router.get('/roles', authorizeRoles('admin', 'staff'), reportsController.getRoles);
router.get('/audit-logs', authorizeRoles('admin', 'staff'), reportsController.getAuditLogs);
router.get('/settings', authorizeRoles('admin', 'staff'), reportsController.getSettings);
router.put('/settings', authorizeRoles('admin'), reportsController.updateSettings);

export default router;
