import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as businessService from './business.service.js';

export const register = asyncHandler(async (req, res) => {
  const business = await businessService.registerBusiness(req.user.id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Business registration submitted for admin approval',
    data: { business },
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  const business = await businessService.getBusinessProfile(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Business profile fetched',
    data: { business },
  });
});

export const getStatus = asyncHandler(async (req, res) => {
  const status = await businessService.getBusinessStatus(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Business approval status fetched',
    data: status,
  });
});
