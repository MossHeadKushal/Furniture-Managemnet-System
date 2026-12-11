import { apiClient } from './apiClient';

// Suppliers
export const fetchSuppliers = async () => {
  const res = await apiClient.get('/suppliers');
  return res.data.data.suppliers;
};

export const fetchSupplierDetail = async (id) => {
  const res = await apiClient.get(`/suppliers/${id}`);
  return res.data.data.supplier;
};

export const createSupplier = async (payload) => {
  const res = await apiClient.post('/suppliers', payload);
  return res.data.data.supplier;
};

export const updateSupplier = async (id, payload) => {
  const res = await apiClient.put(`/suppliers/${id}`, payload);
  return res.data.data.supplier;
};

// Purchase Orders
export const fetchPurchaseOrders = async (status = 'all') => {
  const params = status && status !== 'all' ? { status } : {};
  const res = await apiClient.get('/purchase-orders', { params });
  return res.data.data.purchaseOrders;
};

export const fetchPurchaseOrderDetail = async (id) => {
  const res = await apiClient.get(`/purchase-orders/${id}`);
  return res.data.data.purchaseOrder;
};

export const createPurchaseOrder = async (payload) => {
  const res = await apiClient.post('/purchase-orders', payload);
  return res.data.data.purchaseOrder;
};

export const updatePoStatus = async (id, status) => {
  const res = await apiClient.patch(`/purchase-orders/${id}/status`, { status });
  return res.data.data.purchaseOrder;
};

export const receivePoGoods = async (id, payload) => {
  const res = await apiClient.post(`/purchase-orders/${id}/receive`, payload);
  return res.data.data.purchaseOrder;
};

// Orders, Payments & Deliveries
export const fetchAdminOrders = async (status = 'all') => {
  const params = status && status !== 'all' ? { status } : {};
  const res = await apiClient.get('/admin/orders', { params });
  return res.data.data.orders;
};

export const fetchPayments = async (params = {}) => {
  const res = await apiClient.get('/payments', { params });
  return res.data.data.payments;
};

export const createPayment = async (payload) => {
  const res = await apiClient.post('/payments', payload);
  return res.data.data.payment;
};

export const confirmPayment = async (id, payload) => {
  const res = await apiClient.post(`/payments/${id}/confirm`, payload);
  return res.data.data;
};

export const refundPayment = async (id, payload) => {
  const res = await apiClient.post(`/payments/${id}/refund`, payload);
  return res.data.data;
};

export const fetchDeliveries = async () => {
  const res = await apiClient.get('/deliveries');
  return res.data.data.deliveries;
};

export const assignDelivery = async (payload) => {
  const res = await apiClient.post('/deliveries', payload);
  return res.data.data.delivery;
};

export const updateDeliveryStatus = async (id, payload) => {
  const res = await apiClient.patch(`/deliveries/${id}/status`, payload);
  return res.data.data.delivery;
};

// Furniture Fulfillment
export const fetchInstallations = async () => {
  const res = await apiClient.get('/fulfillment/installations');
  return res.data.data.installations;
};

export const scheduleInstallation = async (payload) => {
  const res = await apiClient.post('/fulfillment/installations', payload);
  return res.data.data.installation;
};

export const updateInstallationStatus = async (id, payload) => {
  const res = await apiClient.patch(`/fulfillment/installations/${id}`, payload);
  return res.data.data.installation;
};

export const fetchCustomOrders = async () => {
  const res = await apiClient.get('/fulfillment/custom-orders');
  return res.data.data.customOrders;
};

export const updateCustomProduction = async (id, payload) => {
  const res = await apiClient.patch(`/fulfillment/custom-orders/${id}`, payload);
  return res.data.data.customOrder;
};

export const fetchReturnRequests = async () => {
  const res = await apiClient.get('/fulfillment/returns');
  return res.data.data.returns;
};

export const reviewReturnRequest = async (id, payload) => {
  const res = await apiClient.patch(`/fulfillment/returns/${id}`, payload);
  return res.data.data.returnRequest;
};
