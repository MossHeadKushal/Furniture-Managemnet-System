import { createContext, useContext, useEffect, useState } from 'react';
import {
  loginAdmin,
  logoutAdmin,
  refreshAdminSession,
} from '../services/adminAuthService';
import { getCsrfTokenFromCookie } from '../services/apiClient';

const AdminAuthContext = createContext(null);

const isAllowedAdminRole = (role) => role === 'admin' || role === 'staff';

export function AdminAuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const restore = async () => {
      if (!getCsrfTokenFromCookie()) {
        if (mounted) setIsLoading(false);
        return;
      }
      try {
        const user = await refreshAdminSession();
        if (!mounted) return;
        if (isAllowedAdminRole(user.role)) {
          setAdminUser(user);
        } else {
          await logoutAdmin();
        }
      } catch {
        if (mounted) setAdminUser(null);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    restore();
    return () => {
      mounted = false;
    };
  }, []);

  const login = async (credentials) => {
    const user = await loginAdmin(credentials);
    if (!isAllowedAdminRole(user.role)) {
      await logoutAdmin();
      throw new Error('Access denied: Administrator or staff account required.');
    }
    setAdminUser(user);
    return user;
  };

  const logout = async () => {
    await logoutAdmin();
    setAdminUser(null);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        isLoading,
        isAuthenticated: Boolean(adminUser),
        login,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
};
