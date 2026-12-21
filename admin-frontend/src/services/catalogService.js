import { apiClient } from './apiClient';

export const formatImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  return `${origin}${url}`;
};

export const fetchCategories = async () => {
  const res = await apiClient.get('/categories');
  return res.data.data.categories;
};

export const createCategory = async (payload) => {
  const res = await apiClient.post('/categories', payload);
  return res.data.data.category;
};

export const updateCategory = async (id, payload) => {
  const res = await apiClient.put(`/categories/${id}`, payload);
  return res.data.data.category;
};

export const deleteCategory = async (id) => {
  const res = await apiClient.delete(`/categories/${id}`);
  return res.data;
};

export const uploadCategoryImage = async (id, formData) => {
  const res = await apiClient.post(`/categories/${id}/image`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data.category;
};

export const fetchProducts = async (params = {}) => {
  const res = await apiClient.get('/products', { params });
  return res.data.data;
};

export const fetchProductById = async (id) => {
  const res = await apiClient.get(`/products/${id}`);
  return res.data.data.product;
};

export const createProduct = async (payload) => {
  const res = await apiClient.post('/products', payload);
  return res.data.data.product;
};

export const updateProduct = async (id, payload) => {
  const res = await apiClient.put(`/products/${id}`, payload);
  return res.data.data.product;
};

export const deleteProduct = async (id) => {
  const res = await apiClient.delete(`/products/${id}`);
  return res.data;
};

export const createVariant = async (productId, payload) => {
  const res = await apiClient.post(`/products/${productId}/variants`, payload);
  return res.data.data.variant;
};

export const updateVariant = async (variantId, payload) => {
  const res = await apiClient.put(`/variants/${variantId}`, payload);
  return res.data.data.variant;
};

export const deleteVariant = async (variantId) => {
  const res = await apiClient.delete(`/variants/${variantId}`);
  return res.data;
};

export const uploadProductImages = async (productId, formData) => {
  const res = await apiClient.post(`/products/${productId}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data.images;
};

export const updateProductImage = async (productId, imageId, payload) => {
  const res = await apiClient.patch(`/products/${productId}/images/${imageId}`, payload);
  return res.data.data.image;
};

export const deleteProductImage = async (productId, imageId) => {
  const res = await apiClient.delete(`/products/${productId}/images/${imageId}`);
  return res.data;
};
