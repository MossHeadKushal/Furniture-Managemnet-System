import { apiClient } from './apiClient';

export const fetchOverviewReport = async (params = {}) => {
  const res = await apiClient.get('/reports/overview', { params });
  return res.data.data;
};

export const fetchSalesReport = async (params = {}) => {
  const res = await apiClient.get('/reports/sales', { params });
  return res.data.data;
};

export const fetchInventoryReport = async () => {
  const res = await apiClient.get('/reports/inventory');
  return res.data.data;
};

export const fetchCustomerReport = async (params = {}) => {
  const res = await apiClient.get('/reports/customers', { params });
  return res.data.data;
};

export const fetchOrderReport = async (params = {}) => {
  const res = await apiClient.get('/reports/orders', { params });
  return res.data.data;
};

export const fetchStaffAccounts = async () => {
  const res = await apiClient.get('/admin/staff');
  return res.data.data.staff;
};

export const createStaffAccount = async (payload) => {
  const res = await apiClient.post('/admin/staff', payload);
  return res.data.data.staff;
};

export const updateStaffAccount = async (id, payload) => {
  const res = await apiClient.patch(`/admin/staff/${id}`, payload);
  return res.data.data.staff;
};

export const fetchRoles = async () => {
  const res = await apiClient.get('/admin/roles');
  return res.data.data.roles;
};

export const fetchAuditLogs = async (params = {}) => {
  const res = await apiClient.get('/admin/audit-logs', { params });
  return res.data.data;
};

export const fetchAdminSettings = async () => {
  const res = await apiClient.get('/admin/settings');
  return res.data.data.settings;
};

export const updateAdminSettings = async (payload) => {
  const res = await apiClient.put('/admin/settings', payload);
  return res.data.data.settings;
};
