import { apiClient } from './apiClient';

export const fetchAdminQuotations = async (status = 'all') => {
  const params = status && status !== 'all' ? { status } : {};
  const res = await apiClient.get('/admin/quotations', { params });
  return res.data.data.quotations;
};

export const fetchAdminQuotationDetail = async (id) => {
  const res = await apiClient.get(`/admin/quotations/${id}`);
  return res.data.data.quotation;
};

export const reviewAdminQuotation = async (id, payload) => {
  const res = await apiClient.patch(`/admin/quotations/${id}`, payload);
  return res.data.data.quotation;
};

export const convertQuotationToOrder = async (id, payload) => {
  const res = await apiClient.post(`/admin/quotations/${id}/convert`, payload);
  return res.data.data.order;
};

export const updateBusinessCredit = async (businessId, payload) => {
  const res = await apiClient.patch(`/admin/business/${businessId}/credit`, payload);
  return res.data.data.business;
};

export const fetchBusinessCreditTransactions = async (businessId) => {
  const res = await apiClient.get(`/admin/business/${businessId}/credit-transactions`);
  return res.data.data.transactions;
};
