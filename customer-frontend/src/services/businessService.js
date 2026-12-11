import { apiClient } from './apiClient';

export const registerBusiness = async (payload) => {
  const res = await apiClient.post('/business/register', payload);
  return res.data.data.business;
};

export const fetchBusinessProfile = async () => {
  const res = await apiClient.get('/business/profile');
  return res.data.data.business;
};

export const fetchBusinessStatus = async () => {
  const res = await apiClient.get('/business/status');
  return res.data.data;
};
