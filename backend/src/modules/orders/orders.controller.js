import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as ordersService from './orders.service.js';

export const createOrder = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers['idempotency-key'] || null;
  const { order, idempotentReplay } = await ordersService.createOrder(
    req.user,
    req.body,
    idempotencyKey
  );

  return sendSuccess(res, {
    statusCode: idempotentReplay ? 200 : 201,
    message: idempotentReplay ? 'Order already placed (idempotent replay)' : 'Order placed successfully',
    data: { order },
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const result = await ordersService.listUserOrders(req.user.id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Orders fetched successfully',
    data: result,
  });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await ordersService.getOrderDetails(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Order details fetched successfully',
    data: { order },
  });
});
