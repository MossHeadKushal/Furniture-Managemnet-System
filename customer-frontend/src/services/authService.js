import { apiClient, setAccessToken, setCsrfToken } from './apiClient';

export const registerUser = async (payload) => {
  const res = await apiClient.post('/auth/register', payload);
  const { user, accessToken, csrfToken } = res.data.data;
  setAccessToken(accessToken);
  setCsrfToken(csrfToken);
  return user;
};

export const loginUser = async (payload) => {
  const res = await apiClient.post('/auth/login', payload);
  const { user, accessToken, csrfToken } = res.data.data;
  setAccessToken(accessToken);
  setCsrfToken(csrfToken);
  return user;
};

export const refreshSession = async () => {
  const res = await apiClient.post('/auth/refresh');
  const { user, accessToken, csrfToken } = res.data.data;
  setAccessToken(accessToken);
  setCsrfToken(csrfToken);
  return user;
};

export const logoutUser = async () => {
  try {
    await apiClient.post('/auth/logout');
  } finally {
    setAccessToken(null);
    setCsrfToken(null);
  }
};

export const fetchCurrentUser = async () => {
  const res = await apiClient.get('/auth/me');
  return res.data.data.user;
};

export const fetchUserProfile = async () => {
  const res = await apiClient.get('/users/profile');
  return res.data.data.profile;
};

export const updateUserProfile = async (payload) => {
  const res = await apiClient.patch('/users/profile', payload);
  return res.data.data.profile;
};
