import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as addressesService from './addresses.service.js';

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await addressesService.listAddresses(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Addresses fetched successfully',
    data: { addresses },
  });
});

export const createAddress = asyncHandler(async (req, res) => {
  const address = await addressesService.createAddress(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Address saved successfully',
    data: { address },
  });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await addressesService.updateAddress(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Address updated successfully',
    data: { address },
  });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  await addressesService.deleteAddress(req.user.id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Address deleted successfully',
  });
});
