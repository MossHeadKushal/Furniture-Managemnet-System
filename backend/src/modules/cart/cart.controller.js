import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as cartService from './cart.service.js';

export const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.buildCartSummary(req.user, req.query.deliveryMethod);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cart fetched successfully',
    data: { cart },
  });
});

export const addItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addCartItem(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Item added to cart',
    data: { cart },
  });
});

export const updateItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateCartItem(req.user, req.params.itemId, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cart updated',
    data: { cart },
  });
});

export const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCartItem(req.user, req.params.itemId);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Item removed from cart',
    data: { cart },
  });
});

export const clear = asyncHandler(async (req, res) => {
  const cart = await cartService.clearCart(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cart cleared',
    data: { cart },
  });
});
