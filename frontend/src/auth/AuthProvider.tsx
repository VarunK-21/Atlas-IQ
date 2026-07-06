import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import { getMe, login as loginRequest, register as registerRequest } from "../api/auth";
import { AUTH_EXPIRED_EVENT } from "../api/client";
import type { RegisterPayload, User } from "../api/types";
import {
  clearStoredToken,
  getStoredToken,
  storeToken,
} from "../lib/auth-storage";
import { AuthContext, type AuthContextValue } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<User | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = getStoredToken();

    if (!storedToken) {
      setUser(null);
      return;
    }

    const currentUser = await getMe();
    setUser(currentUser);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function bootstrap() {
      try {
        await refreshUser();
      } catch {
        if (isMounted) {
          logout();
        }
      } finally {
        if (isMounted) {
          setIsBootstrapping(false);
        }
      }
    }

    void bootstrap();

    return () => {
      isMounted = false;
    };
  }, [logout, refreshUser]);

  useEffect(() => {
    function handleAuthExpired() {
      logout();
      toast.error("Your session expired. Please sign in again.");
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, [logout]);

  const login = useCallback(
    async (email: string, password: string) => {
      const authToken = await loginRequest(email, password);
      storeToken(authToken.access_token);
      setToken(authToken.access_token);
      const currentUser = await getMe();
      setUser(currentUser);
      toast.success("Login successful");
    },
    [],
  );

  const register = useCallback(async (payload: RegisterPayload) => {
    await registerRequest(payload);
    toast.success("Account created. Signing you in...");
    await login(payload.email, payload.password);
  }, [login]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isBootstrapping,
      login,
      register,
      logout,
      refreshUser,
    }),
    [isBootstrapping, login, logout, refreshUser, register, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
