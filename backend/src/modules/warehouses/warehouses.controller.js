import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as warehousesService from './warehouses.service.js';

export const getWarehouses = asyncHandler(async (req, res) => {
  const activeOnly = req.query.active === 'true';
  const warehouses = await warehousesService.listWarehouses({ activeOnly });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Warehouses fetched successfully',
    data: { warehouses },
  });
});

export const createWarehouse = asyncHandler(async (req, res) => {
  const warehouse = await warehousesService.createWarehouse(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Warehouse created successfully',
    data: { warehouse },
  });
});

export const updateWarehouse = asyncHandler(async (req, res) => {
  const warehouse = await warehousesService.updateWarehouse(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Warehouse updated successfully',
    data: { warehouse },
  });
});
