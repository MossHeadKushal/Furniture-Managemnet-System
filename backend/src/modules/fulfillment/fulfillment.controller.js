import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as fulfillmentService from './fulfillment.service.js';

export const adminGetOrders = asyncHandler(async (req, res) => {
  const orders = await fulfillmentService.adminListOrders(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Orders fetched', data: { orders } });
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const order = await fulfillmentService.adminUpdateOrderStatus(req.params.id, req.body.orderStatus);
  return sendSuccess(res, { statusCode: 200, message: 'Order status updated', data: { order } });
});

export const getDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await fulfillmentService.listDeliveries(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Deliveries fetched', data: { deliveries } });
});

export const assignDelivery = asyncHandler(async (req, res) => {
  const delivery = await fulfillmentService.assignDelivery(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Delivery assigned', data: { delivery } });
});

export const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const delivery = await fulfillmentService.updateDeliveryStatus(req.params.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Delivery status updated', data: { delivery } });
});

export const getInstallations = asyncHandler(async (req, res) => {
  const installations = await fulfillmentService.listInstallations(req.user);
  return sendSuccess(res, { statusCode: 200, message: 'Installations fetched', data: { installations } });
});

export const scheduleInstallation = asyncHandler(async (req, res) => {
  const installation = await fulfillmentService.scheduleInstallation(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Installation scheduled', data: { installation } });
});

export const updateInstallation = asyncHandler(async (req, res) => {
  const installation = await fulfillmentService.updateInstallationStatus(req.params.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Installation updated', data: { installation } });
});

export const getCustomOrders = asyncHandler(async (req, res) => {
  const customOrders = await fulfillmentService.listCustomOrders(req.user);
  return sendSuccess(res, { statusCode: 200, message: 'Custom orders fetched', data: { customOrders } });
});

export const createCustomOrder = asyncHandler(async (req, res) => {
  const customOrder = await fulfillmentService.createCustomOrder(req.user.id, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Custom order created', data: { customOrder } });
});

export const updateCustomOrder = asyncHandler(async (req, res) => {
  const customOrder = await fulfillmentService.updateCustomProductionStatus(req.params.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Production status updated', data: { customOrder } });
});

export const getWarranties = asyncHandler(async (req, res) => {
  const warranties = await fulfillmentService.listWarranties(req.user);
  return sendSuccess(res, { statusCode: 200, message: 'Warranties fetched', data: { warranties } });
});

export const registerWarranty = asyncHandler(async (req, res) => {
  const warranty = await fulfillmentService.registerWarranty(req.user, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Warranty registered', data: { warranty } });
});

export const getReturns = asyncHandler(async (req, res) => {
  const returns = await fulfillmentService.listReturnRequests(req.user);
  return sendSuccess(res, { statusCode: 200, message: 'Return requests fetched', data: { returns } });
});

export const createReturn = asyncHandler(async (req, res) => {
  const returnRequest = await fulfillmentService.createReturnRequest(req.user.id, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Return request submitted', data: { returnRequest } });
});

export const reviewReturn = asyncHandler(async (req, res) => {
  const returnRequest = await fulfillmentService.reviewReturnRequest(req.params.id, req.user.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Return request updated', data: { returnRequest } });
});
