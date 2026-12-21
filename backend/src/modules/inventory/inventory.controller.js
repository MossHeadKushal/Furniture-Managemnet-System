import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as inventoryService from './inventory.service.js';

export const getInventory = asyncHandler(async (req, res) => {
  const items = await inventoryService.listInventory(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Inventory fetched successfully',
    data: { inventory: items },
  });
});

export const getMovements = asyncHandler(async (req, res) => {
  const result = await inventoryService.listStockMovements(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Stock movements fetched successfully',
    data: result,
  });
});

export const getVariantInventory = asyncHandler(async (req, res) => {
  const isAdminOrStaff = req.user && (req.user.role === 'admin' || req.user.role === 'staff');
  const summary = await inventoryService.getVariantInventorySummary(
    req.params.variantId,
    Boolean(isAdminOrStaff)
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Variant inventory fetched successfully',
    data: { inventory: summary },
  });
});

export const adjust = asyncHandler(async (req, res) => {
  const result = await inventoryService.adjustInventory(req.body, req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Inventory adjusted successfully',
    data: result,
  });
});

export const transfer = asyncHandler(async (req, res) => {
  const result = await inventoryService.transferInventory(req.body, req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Inventory transferred successfully',
    data: result,
  });
});

export const getSimpleInventory = asyncHandler(async (req, res) => {
  const items = await inventoryService.listSimpleInventory(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Product stock fetched successfully',
    data: { items },
  });
});

export const setStock = asyncHandler(async (req, res) => {
  const result = await inventoryService.setVariantStock(req.body, req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Product stock updated successfully',
    data: result,
  });
});
