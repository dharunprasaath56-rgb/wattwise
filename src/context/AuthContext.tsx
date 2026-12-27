import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

type AppUser = {
  id: string;
  email: string;
  user_metadata?: {
    name?: string;
    full_name?: string;
  };
};

type AppSession = {
  access_token: string;
  user: AppUser;
};

type AuthContextType = {
  session: AppSession | null;
  user: AppUser | null;
  loading: boolean;
  signIn: (
    email: string,
    password: string
  ) => Promise<{ error: string | null }>;
  signUp: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Express backend URL
const API_URL = 'http://localhost:4000/api';
const TOKEN_KEY = 'wattwise_token';

function makeUser(data: {
  id: string | number;
  email: string;
  name?: string;
  full_name?: string;
}): AppUser {
  const name = data.name ?? data.full_name ?? '';

  return {
    id: String(data.id),
    email: data.email,
    user_metadata: {
      name,
      full_name: name,
    },
  };
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] = useState<AppSession | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        const token = localStorage.getItem(TOKEN_KEY);

        if (!token) return;

        const response = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          localStorage.removeItem(TOKEN_KEY);
          return;
        }

        const result = await response.json();
        const restoredUser = makeUser(result.user);

        if (mounted) {
          setUser(restoredUser);
          setSession({
            access_token: token,
            user: restoredUser,
          });
        }
      } catch (error) {
        console.error('Session restore failed:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = async (
    email: string,
    password: string
  ): Promise<{ error: string | null }> => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          error: result.error ?? 'Login failed.',
        };
      }

      if (!result.token || !result.user) {
        return {
          error: 'Invalid response received from the server.',
        };
      }

      const nextUser = makeUser(result.user);

      const nextSession: AppSession = {
        access_token: result.token,
        user: nextUser,
      };

      localStorage.setItem(TOKEN_KEY, result.token);
      setUser(nextUser);
      setSession(nextSession);

      return { error: null };
    } catch (error) {
      console.error('Login request failed:', error);

      return {
        error:
          'Cannot connect to the server. Check that the backend is running.',
      };
    }
  };

  const signUp = async (
    name: string,
    email: string,
    password: string
  ): Promise<{ error: string | null }> => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          error:
            result.error ??
            result.message ??
            'Registration failed.',
        };
      }

      if (!result.token || !result.user) {
        return {
          error: 'Invalid response received from the server.',
        };
      }

      const nextUser = makeUser(result.user);

      const nextSession: AppSession = {
        access_token: result.token,
        user: nextUser,
      };

      localStorage.setItem(TOKEN_KEY, result.token);
      setUser(nextUser);
      setSession(nextSession);

      return { error: null };
    } catch (error) {
      console.error('Registration request failed:', error);

      return {
        error:
          'Cannot connect to the server. Check that the backend is running.',
      };
    }
  };

  const signOut = async (): Promise<void> => {
    localStorage.removeItem(TOKEN_KEY);
    setSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        signIn,
        signUp,
        signOut,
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