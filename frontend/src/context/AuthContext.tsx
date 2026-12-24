import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/authApi';
import { userApi } from '../api/userApi';
import { registerUnauthorizedHandler } from '../api/axiosClient';
import type {
  LoginRequest,
  RegisterRequest,
  UserResponse,
  UserRole,
} from '../types/api';

interface AuthContextValue {
  user: UserResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginRequest) => Promise<UserResponse>;
  register: (payload: RegisterRequest) => Promise<UserResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserResponse | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Returns the landing dashboard path appropriate for the authenticated user's role.
export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case 'REVIEW_OFFICER':
      return '/officer/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
    case 'CUSTOMER':
    default:
      return '/customer/overview';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  // Restore Redis HTTP session cookie on page reload via GET /api/users/me
  const refreshUser = useCallback(async (): Promise<UserResponse | null> => {
    try {
      const me = await userApi.getMe();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await userApi.getMe();
        if (active) setUser(me);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    // Automatically clear local auth state if a protected API returns 401
    registerUnauthorizedHandler(() => {
      setUser(null);
      queryClient.clear();
    });

    return () => {
      active = false;
    };
  }, [queryClient]);

  const login = useCallback(
    async (payload: LoginRequest): Promise<UserResponse> => {
      const resp = await authApi.login(payload);
      queryClient.clear();
      setUser(resp.user);
      return resp.user;
    },
    [queryClient],
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<UserResponse> => {
      const resp = await authApi.register(payload);
      return resp.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
