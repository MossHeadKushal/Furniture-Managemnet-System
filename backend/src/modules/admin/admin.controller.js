import { asyncHandler } from '../../utils/asyncHandler.js';
import { recordAuditLog } from '../../utils/auditLog.js';
import { sendSuccess } from '../../utils/response.js';
import * as adminService from './admin.service.js';

export const getBusinesses = asyncHandler(async (req, res) => {
  const businesses = await adminService.listBusinesses(req.query.status);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Businesses fetched successfully',
    data: { businesses },
  });
});

export const approveOrRejectBusiness = asyncHandler(async (req, res) => {
  const business = await adminService.updateBusinessApproval(
    req.params.id,
    req.user.id,
    req.body
  );

  await recordAuditLog({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: `business_${business.approvalStatus}`,
    entityType: 'business_profile',
    entityId: business.id,
    details: { rejectionReason: business.rejectionReason },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: `Business ${business.approvalStatus} successfully`,
    data: { business },
  });
});

export const getCustomers = asyncHandler(async (_req, res) => {
  const customers = await adminService.listCustomers();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Customers fetched successfully',
    data: { customers },
  });
});
