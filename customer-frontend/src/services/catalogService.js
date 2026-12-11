import { apiClient } from './apiClient';

export const formatImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  return `${origin}${url}`;
};

export const fetchCategories = async () => {
  const res = await apiClient.get('/categories', { params: { active: 'true' } });
  return res.data.data.categories;
};

export const fetchProducts = async (params = {}) => {
  const res = await apiClient.get('/products', { params });
  return res.data.data;
};

export const fetchProductDetail = async (idOrSlug) => {
  const res = await apiClient.get(`/products/${idOrSlug}`);
  return res.data.data.product;
};

export const fetchVariantPricing = async (variantId, qty = 1) => {
  const res = await apiClient.get(`/pricing/${variantId}`, { params: { qty } });
  return res.data.data.pricing;
};

export const fetchVariantInventory = async (variantId) => {
  const res = await apiClient.get(`/inventory/${variantId}`);
  return res.data.data.inventory;
};
