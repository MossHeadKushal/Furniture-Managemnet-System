import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as paymentsService from './payments.service.js';

export const getPayments = asyncHandler(async (req, res) => {
  const payments = await paymentsService.listPayments(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payments fetched successfully',
    data: { payments },
  });
});

export const createPayment = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers['idempotency-key'] || null;
  const { payment, idempotentReplay } = await paymentsService.createPaymentAttempt(
    req.user,
    req.body,
    idempotencyKey
  );
  return sendSuccess(res, {
    statusCode: idempotentReplay ? 200 : 201,
    message: idempotentReplay ? 'Payment already recorded' : 'Payment recorded as pending',
    data: { payment },
  });
});

export const confirmPayment = asyncHandler(async (req, res) => {
  const result = await paymentsService.confirmPayment(req.params.id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Payment marked ${result.payment.status}`,
    data: result,
  });
});

export const providerCallback = asyncHandler(async (req, res) => {
  const result = await paymentsService.processProviderCallback(req.params.provider, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: result.idempotentReplay ? 'Callback already processed' : 'Callback processed',
    data: result,
  });
});

export const refundPayment = asyncHandler(async (req, res) => {
  const result = await paymentsService.createRefund(req.params.id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Refund processed successfully',
    data: result,
  });
});
