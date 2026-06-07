import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { ApiUser } from '@/lib/api';
import { authService } from '@/lib/auth';

interface AuthUser {
  id: string;
  email: string;
  username: string;
  avatar?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (authUser: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => {},
  logout: () => {},
});

export function mapApiUser(user: ApiUser): AuthUser {
  const metadata = user.user_metadata || {};
  return {
    id: user.id,
    email: user.email,
    username: user.username || String(metadata.username || metadata.full_name || user.full_name || user.email.split('@')[0]),
    avatar: user.avatar || String(metadata.avatar_url || metadata.picture || ''),
  };
}

// Backward-compatible export so existing pages keep working after replacing Supabase auth.
export const mapSupabaseUser = mapApiUser;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const login = (authUser: AuthUser) => {
    setUser(authUser);
  };

  const logout = async () => {
    await authService.signOut();
    setUser(null);
  };

  useEffect(() => {
    let mounted = true;

    authService.getSession()
      .then(({ user: apiUser }) => {
        if (mounted && apiUser) login(mapApiUser(apiUser));
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
