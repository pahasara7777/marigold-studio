import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { refreshSession, setAccessToken, setAuthLostHandler } from '../api/client.js';
import { authApi } from '../services/index.js';

const AuthContext = createContext(null);
export const STAFF = ['admin', 'manager', 'stylist', 'cashier'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Restore the session from the HttpOnly refresh cookie on first load.
  useEffect(() => {
    let live = true;
    refreshSession()
      .then((d) => live && setUser(d.user))
      .catch(() => {})
      .finally(() => live && setReady(true));
    setAuthLostHandler(() => setUser(null));
    return () => { live = false; };
  }, []);

  const start = useCallback(({ data }) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      isStaff: !!user && STAFF.includes(user.role),
      login: async (b) => start(await authApi.login(b)),
      register: async (b) => start(await authApi.register(b)),
      logout: async () => {
        await authApi.logout().catch(() => {});
        setAccessToken(null);
        setUser(null);
      },
      setUser,
    }),
    [user, ready, start]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
