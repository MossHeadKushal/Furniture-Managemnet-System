import { apiClient, setAccessToken, setCsrfToken } from './apiClient';

export const loginAdmin = async (payload) => {
  const res = await apiClient.post('/auth/login', payload);
  const { user, accessToken, csrfToken } = res.data.data;
  setAccessToken(accessToken);
  setCsrfToken(csrfToken);
  return user;
};

export const refreshAdminSession = async () => {
  const res = await apiClient.post('/auth/refresh');
  const { user, accessToken, csrfToken } = res.data.data;
  setAccessToken(accessToken);
  setCsrfToken(csrfToken);
  return user;
};

export const logoutAdmin = async () => {
  try {
    await apiClient.post('/auth/logout');
  } finally {
    setAccessToken(null);
    setCsrfToken(null);
  }
};
