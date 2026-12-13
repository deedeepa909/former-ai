import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AuthUser,
  getAuthSession,
  loginAccount,
  logoutAccount,
  registerAccount,
  updateUserProfile,
} from '@/services/authService';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  login: (payload: {
    username: string;
    password: string;
    remember_me?: boolean;
  }) => Promise<AuthUser>;
  register: (payload: {
    full_name: string;
    username: string;
    password: string;
  }) => Promise<{ user: AuthUser; recovery_code: string }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  saveProfile: (payload: {
    full_name?: string;
    preferred_market?: string;
    preferred_language?: 'en' | 'kn' | 'hi';
    preferred_commodity?: 'Tomato' | 'Onion';
  }) => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const sess = await getAuthSession();
      setUser(sess.authenticated ? sess.user : null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(
    async (payload: {
      username: string;
      password: string;
      remember_me?: boolean;
    }) => {
      const loggedIn = await loginAccount(payload);
      setUser(loggedIn);
      return loggedIn;
    },
    []
  );

  const register = useCallback(
    async (payload: {
      full_name: string;
      username: string;
      password: string;
    }) => {
      return await registerAccount(payload);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
    } finally {
      setUser(null);
    }
  }, []);

  const saveProfile = useCallback(
    async (payload: {
      full_name?: string;
      preferred_market?: string;
      preferred_language?: 'en' | 'kn' | 'hi';
      preferred_commodity?: 'Tomato' | 'Onion';
    }) => {
      const updated = await updateUserProfile(payload);
      setUser(updated);
      return updated;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        authLoading,
        login,
        register,
        logout,
        refreshSession,
        saveProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
