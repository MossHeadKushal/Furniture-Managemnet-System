import { apiClient, setAccessToken, setCsrfToken } from './apiClient';

export const loginAdmin = async (payload) => {
  const res = await apiClient.post('/auth/login', payload);
  const { user, accessToken, csrfToken } = res.data.data;
  setAccessToken(accessToken);
  setCsrfToken(csrfToken);
  return user;
};

let pendingRefreshPromise = null;

export const refreshAdminSession = async () => {
  if (!pendingRefreshPromise) {
    pendingRefreshPromise = apiClient
      .post('/auth/refresh')
      .then((res) => {
        const { user, accessToken, csrfToken } = res.data.data;
        setAccessToken(accessToken);
        setCsrfToken(csrfToken);
        return user;
      })
      .finally(() => {
        pendingRefreshPromise = null;
      });
  }
  return pendingRefreshPromise;
};

export const logoutAdmin = async () => {
  try {
    await apiClient.post('/auth/logout');
  } finally {
    setAccessToken(null);
    setCsrfToken(null);
  }
};
