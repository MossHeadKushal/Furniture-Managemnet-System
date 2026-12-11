import { apiClient } from './apiClient';

export const fetchCart = async (deliveryMethod = 'white_glove') => {
  const res = await apiClient.get('/cart', { params: { deliveryMethod } });
  return res.data.data.cart;
};

export const addCartItem = async (payload) => {
  const res = await apiClient.post('/cart/items', payload);
  return res.data.data.cart;
};

export const updateCartItem = async (itemId, quantity) => {
  const res = await apiClient.patch(`/cart/items/${itemId}`, { quantity });
  return res.data.data.cart;
};

export const removeCartItem = async (itemId) => {
  const res = await apiClient.delete(`/cart/items/${itemId}`);
  return res.data.data.cart;
};

export const clearCart = async () => {
  const res = await apiClient.delete('/cart');
  return res.data.data.cart;
};

export const placeOrder = async (payload, idempotencyKey) => {
  const res = await apiClient.post('/orders', payload, {
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
  });
  return res.data.data.order;
};

export const fetchMyOrders = async (params = {}) => {
  const res = await apiClient.get('/orders', { params });
  return res.data.data;
};

export const fetchOrderDetails = async (idOrOrderNumber) => {
  const res = await apiClient.get(`/orders/${idOrOrderNumber}`);
  return res.data.data.order;
};

export const fetchAddresses = async () => {
  const res = await apiClient.get('/addresses');
  return res.data.data.addresses;
};

export const createAddress = async (payload) => {
  const res = await apiClient.post('/addresses', payload);
  return res.data.data.address;
};

export const updateAddress = async (id, payload) => {
  const res = await apiClient.put(`/addresses/${id}`, payload);
  return res.data.data.address;
};

export const deleteAddress = async (id) => {
  const res = await apiClient.delete(`/addresses/${id}`);
  return res.data;
};

export const fetchWishlist = async () => {
  const res = await apiClient.get('/wishlist');
  return res.data.data.items;
};

export const addToWishlist = async (productId) => {
  const res = await apiClient.post('/wishlist', { productId });
  return res.data;
};

export const removeFromWishlist = async (productId) => {
  const res = await apiClient.delete(`/wishlist/${productId}`);
  return res.data;
};

export const registerOrderWarranty = async (payload) => {
  const res = await apiClient.post('/fulfillment/warranties', payload);
  return res.data.data.warranty;
};

export const submitReturnRequest = async (payload) => {
  const res = await apiClient.post('/fulfillment/returns', payload);
  return res.data.data.returnRequest;
};
