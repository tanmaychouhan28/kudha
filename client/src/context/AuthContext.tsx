import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { apiRequest, setAuthToken, getAuthToken } from '../api/client';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginCustomer: (phone: string, password: string) => Promise<User>;
  registerCustomer: (data: any) => Promise<User>;
  loginDealer: (identifier: string, password: string) => Promise<User>;
  registerDealer: (data: any) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await apiRequest<{ user: User }>('/auth/me');
      setUser(res.user);
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const loginCustomer = async (phone: string, password: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/auth/customer/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const registerCustomer = async (data: any) => {
    const res = await apiRequest<{ token: string; user: User }>('/auth/customer/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const loginDealer = async (identifier: string, password: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/auth/dealer/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const registerDealer = async (data: any) => {
    const res = await apiRequest<{ token: string; user: User }>('/auth/dealer/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginCustomer,
        registerCustomer,
        loginDealer,
        registerDealer,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
