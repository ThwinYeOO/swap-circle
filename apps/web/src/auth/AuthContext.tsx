import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {
  AuthSession,
  PublicUser,
  UpdateUserProfile,
  VerificationStarted,
} from '@swapcircle/shared';
import { apiRequest, ApiRequestError } from '../services/api';

type AuthContextValue = {
  accessToken: string | null;
  user: PublicUser | null;
  isLoading: boolean;
  initializationError: string | null;
  startVerification(phoneNumber: string): Promise<VerificationStarted>;
  verifyCode(phoneNumber: string, code: string): Promise<void>;
  updateProfile(input: UpdateUserProfile): Promise<PublicUser>;
  logout(): Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

let refreshRequest: Promise<AuthSession> | null = null;

function requestRefreshedSession(): Promise<AuthSession> {
  if (!refreshRequest) {
    refreshRequest = apiRequest<AuthSession>('auth/refresh', {
      method: 'POST',
    }).finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}

export function AuthProvider({ children }: { children: ReactNode }): ReactElement {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(null);

  const setSession = useCallback((session: AuthSession) => {
    setAccessToken(session.accessToken);
    setUser(session.user);
    setInitializationError(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const session = await requestRefreshedSession();
    setSession(session);
    return session;
  }, [setSession]);

  useEffect(() => {
    let active = true;

    requestRefreshedSession()
      .then((session) => {
        if (active) {
          setSession(session);
        }
      })
      .catch((error: unknown) => {
        if (
          active &&
          (!(error instanceof ApiRequestError) || error.status !== 401)
        ) {
          setInitializationError(
            error instanceof Error ? error.message : 'Unable to restore your session.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [setSession]);

  const startVerification = useCallback((phoneNumber: string) => {
    return apiRequest<VerificationStarted>('auth/otp/start', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber }),
    });
  }, []);

  const verifyCode = useCallback(
    async (phoneNumber: string, code: string) => {
      const session = await apiRequest<AuthSession>('auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phoneNumber, code }),
      });
      setSession(session);
    },
    [setSession],
  );

  const updateProfile = useCallback(
    async (input: UpdateUserProfile) => {
      if (!accessToken) {
        throw new ApiRequestError('Sign in to update your profile.', 401);
      }

      const update = (token: string) =>
        apiRequest<PublicUser>('users/me', {
          method: 'PATCH',
          accessToken: token,
          body: JSON.stringify(input),
        });

      try {
        const updatedUser = await update(accessToken);
        setUser(updatedUser);
        return updatedUser;
      } catch (error) {
        if (!(error instanceof ApiRequestError) || error.status !== 401) {
          throw error;
        }

        try {
          const session = await refreshSession();
          const updatedUser = await update(session.accessToken);
          setUser(updatedUser);
          return updatedUser;
        } catch (refreshError) {
          if (refreshError instanceof ApiRequestError && refreshError.status === 401) {
            setAccessToken(null);
            setUser(null);
          }
          throw refreshError;
        }
      }
    },
    [accessToken, refreshSession],
  );

  const logout = useCallback(async () => {
    await apiRequest<{ loggedOut: true }>('auth/logout', { method: 'POST' });
    setAccessToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      accessToken,
      user,
      isLoading,
      initializationError,
      startVerification,
      verifyCode,
      updateProfile,
      logout,
    }),
    [
      accessToken,
      user,
      isLoading,
      initializationError,
      startVerification,
      verifyCode,
      updateProfile,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return context;
}
