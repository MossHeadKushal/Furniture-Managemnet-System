import { apiClient } from './apiClient';

export const fetchB2BDashboard = async () => {
  const res = await apiClient.get('/b2b/dashboard');
  return res.data.data;
};

export const fetchWholesaleCatalog = async (params = {}) => {
  const res = await apiClient.get('/b2b/catalog', { params });
  return res.data.data.items;
};

export const fetchB2BOrders = async (params = {}) => {
  const res = await apiClient.get('/b2b/orders', { params });
  return res.data.data;
};

export const fetchQuotations = async () => {
  const res = await apiClient.get('/b2b/quotations');
  return res.data.data.quotations;
};

export const fetchQuotationDetail = async (id) => {
  const res = await apiClient.get(`/b2b/quotations/${id}`);
  return res.data.data.quotation;
};

export const createQuotationRequest = async (payload) => {
  const res = await apiClient.post('/b2b/quotations', payload);
  return res.data.data.quotation;
};

export const respondToQuotation = async (id, action) => {
  const res = await apiClient.patch(`/b2b/quotations/${id}/respond`, { action });
  return res.data.data.quotation;
};
