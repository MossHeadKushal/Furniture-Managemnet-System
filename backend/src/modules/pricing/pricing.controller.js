import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as pricingService from './pricing.service.js';

export const getPricing = asyncHandler(async (req, res) => {
  const pricing = await pricingService.getPricingForVariant(req.params.variantId, {
    user: req.user,
    qty: req.query.qty,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pricing fetched successfully',
    data: { pricing },
  });
});

export const createPricing = asyncHandler(async (req, res) => {
  const rule = await pricingService.createPricingRule(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Pricing rule created successfully',
    data: { rule },
  });
});

export const updatePricing = asyncHandler(async (req, res) => {
  const rule = await pricingService.updatePricingRule(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pricing rule updated successfully',
    data: { rule },
  });
});
