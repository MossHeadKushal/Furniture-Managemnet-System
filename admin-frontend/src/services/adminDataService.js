import { apiClient } from './apiClient';

export const fetchBusinesses = async (status) => {
  const params = status && status !== 'all' ? { status } : {};
  const res = await apiClient.get('/admin/businesses', { params });
  return res.data.data.businesses;
};

export const updateBusinessApproval = async (id, payload) => {
  const res = await apiClient.patch(`/admin/business/${id}/approval`, payload);
  return res.data.data.business;
};

export const fetchCustomers = async () => {
  const res = await apiClient.get('/admin/customers');
  return res.data.data.customers;
};
