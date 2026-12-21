import { apiClient } from './apiClient';

export const fetchWarehouses = async () => {
  const res = await apiClient.get('/warehouses');
  return res.data.data.warehouses;
};

export const createWarehouse = async (payload) => {
  const res = await apiClient.post('/warehouses', payload);
  return res.data.data.warehouse;
};

export const updateWarehouse = async (id, payload) => {
  const res = await apiClient.put(`/warehouses/${id}`, payload);
  return res.data.data.warehouse;
};

export const fetchInventory = async (params = {}) => {
  const res = await apiClient.get('/inventory', { params });
  return res.data.data.inventory;
};

export const fetchSimpleInventory = async (params = {}) => {
  const res = await apiClient.get('/inventory/simple', { params });
  return res.data.data.items;
};

export const setVariantStock = async (payload) => {
  const res = await apiClient.post('/inventory/set-stock', payload);
  return res.data.data;
};

export const fetchStockMovements = async (params = {}) => {
  const res = await apiClient.get('/inventory/movements', { params });
  return res.data.data;
};

export const adjustInventory = async (payload) => {
  const res = await apiClient.post('/inventory/adjust', payload);
  return res.data.data;
};

export const transferInventory = async (payload) => {
  const res = await apiClient.post('/inventory/transfer', payload);
  return res.data.data;
};

export const fetchPricingForVariant = async (variantId) => {
  const res = await apiClient.get(`/pricing/${variantId}`);
  return res.data.data.pricing;
};

export const createPricingRule = async (payload) => {
  const res = await apiClient.post('/pricing', payload);
  return res.data.data.rule;
};

export const updatePricingRule = async (id, payload) => {
  const res = await apiClient.put(`/pricing/${id}`, payload);
  return res.data.data.rule;
};
