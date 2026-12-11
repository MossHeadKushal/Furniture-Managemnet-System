import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as b2bService from './b2b.service.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const dashboard = await b2bService.getB2BDashboard(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'B2B dashboard fetched',
    data: dashboard,
  });
});

export const getCatalog = asyncHandler(async (req, res) => {
  const items = await b2bService.getWholesaleCatalog(req.user, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Wholesale catalog fetched',
    data: { items },
  });
});

export const getOrders = asyncHandler(async (req, res) => {
  const result = await b2bService.getB2BOrders(req.user, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Business orders fetched',
    data: result,
  });
});

export const listQuotations = asyncHandler(async (req, res) => {
  const quotations = await b2bService.listBusinessQuotations(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Quotations fetched',
    data: { quotations },
  });
});

export const createQuotation = asyncHandler(async (req, res) => {
  const quotation = await b2bService.requestQuotation(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Quotation request submitted',
    data: { quotation },
  });
});

export const getQuotation = asyncHandler(async (req, res) => {
  const quotation = await b2bService.getQuotationById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Quotation fetched',
    data: { quotation },
  });
});

export const respondQuotation = asyncHandler(async (req, res) => {
  const quotation = await b2bService.respondToQuotation(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Quotation ${quotation.status}`,
    data: { quotation },
  });
});

// Admin controllers
export const adminGetQuotations = asyncHandler(async (req, res) => {
  const quotations = await b2bService.adminListQuotations(req.query.status);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'All quotations fetched',
    data: { quotations },
  });
});

export const adminGetQuotation = asyncHandler(async (req, res) => {
  const quotation = await b2bService.getQuotationById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Quotation fetched',
    data: { quotation },
  });
});

export const adminReviewQuotation = asyncHandler(async (req, res) => {
  const quotation = await b2bService.adminReviewQuotation(req.params.id, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Quotation updated',
    data: { quotation },
  });
});

export const adminConvertQuotation = asyncHandler(async (req, res) => {
  const order = await b2bService.adminConvertQuotationToOrder(req.params.id, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Quotation converted to order',
    data: { order },
  });
});

export const adminUpdateCredit = asyncHandler(async (req, res) => {
  const business = await b2bService.adminUpdateBusinessCredit(
    req.params.id,
    req.user.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Business credit updated',
    data: { business },
  });
});

export const adminGetCreditTransactions = asyncHandler(async (req, res) => {
  const transactions = await b2bService.adminGetBusinessCreditTransactions(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Credit transactions fetched',
    data: { transactions },
  });
});
