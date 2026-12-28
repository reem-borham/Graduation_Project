import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  authService,
  type AuthSession,
  type AuthUser,
  type ForgotPasswordResult,
  type LoginCredentials,
  type RegisterPayload,
  type ResetPasswordPayload,
} from '../services/authService';

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthSession>;
  register: (payload: RegisterPayload) => Promise<AuthSession>;
  requestPasswordReset: (email: string) => Promise<ForgotPasswordResult>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const existing = authService.getActiveSession();
    setSession(existing);
    setIsInitializing(false);
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await authService.login(credentials);
    setSession(nextSession);
    return nextSession;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const nextSession = await authService.register(payload);
    setSession(nextSession);
    return nextSession;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    return authService.requestPasswordReset(email);
  }, []);

  const resetPassword = useCallback(async (payload: ResetPasswordPayload) => {
    return authService.resetPassword(payload);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      isInitializing,
      login,
      register,
      requestPasswordReset,
      resetPassword,
      logout,
    }),
    [session, isInitializing, login, register, requestPasswordReset, resetPassword, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
