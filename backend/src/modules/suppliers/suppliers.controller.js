import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as suppliersService from './suppliers.service.js';

export const getSuppliers = asyncHandler(async (req, res) => {
  const suppliers = await suppliersService.listSuppliers(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Suppliers fetched successfully',
    data: { suppliers },
  });
});

export const getSupplier = asyncHandler(async (req, res) => {
  const supplier = await suppliersService.getSupplierWithHistory(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Supplier fetched successfully',
    data: { supplier },
  });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await suppliersService.createSupplier(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Supplier created successfully',
    data: { supplier },
  });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await suppliersService.updateSupplier(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Supplier updated successfully',
    data: { supplier },
  });
});
