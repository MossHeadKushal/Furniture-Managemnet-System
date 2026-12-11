import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as poService from './purchaseOrders.service.js';

export const getPurchaseOrders = asyncHandler(async (req, res) => {
  const purchaseOrders = await poService.listPurchaseOrders(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Purchase orders fetched successfully',
    data: { purchaseOrders },
  });
});

export const getPurchaseOrder = asyncHandler(async (req, res) => {
  const purchaseOrder = await poService.getPurchaseOrderById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Purchase order fetched successfully',
    data: { purchaseOrder },
  });
});

export const createPurchaseOrder = asyncHandler(async (req, res) => {
  const purchaseOrder = await poService.createPurchaseOrder(req.body, req.user.id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Purchase order created successfully',
    data: { purchaseOrder },
  });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const purchaseOrder = await poService.updatePurchaseOrderStatus(
    req.params.id,
    req.body.status,
    req.user.id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Purchase order status updated',
    data: { purchaseOrder },
  });
});

export const receiveGoods = asyncHandler(async (req, res) => {
  const purchaseOrder = await poService.receivePurchaseOrderGoods(
    req.params.id,
    req.body,
    req.user.id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Goods received and inventory updated',
    data: { purchaseOrder },
  });
});
