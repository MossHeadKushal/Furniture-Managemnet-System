import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as inquiriesController from './inquiries.controller.js';
import { createInquirySchema, updateInquiryStatusSchema } from './inquiries.schema.js';

const router = Router();

router.post('/', validateBody(createInquirySchema), inquiriesController.createInquiry);

router.get(
  '/admin',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  inquiriesController.adminListInquiries
);

router.patch(
  '/admin/:id',
  authenticateToken,
  authorizeRoles('admin', 'staff'),
  validateBody(updateInquiryStatusSchema),
  inquiriesController.adminUpdateInquiry
);

export default router;
