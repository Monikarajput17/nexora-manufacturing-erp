import { createContext, useContext, useState } from 'react';
import { apiRequest } from '../lib/api';
import { SIMULATED_PERSONAS } from '../data/simulatedData';

const AuthContext = createContext(null);
const SESSION_KEY = 'nexora_erp_demo_session';

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const initial = readStoredSession();
  const [user, setUser] = useState(initial?.user || null);
  const [token, setToken] = useState(initial?.token || null);
  const [mode, setMode] = useState(initial?.mode || 'api');

  const persist = (nextUser, nextToken, nextMode) => {
    setUser(nextUser);
    setToken(nextToken);
    setMode(nextMode);
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ user: nextUser, token: nextToken, mode: nextMode }),
    );
  };

  const loginWithCredentials = async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    persist(data.user, data.token, 'api');
    return data.user;
  };

  const loginWithSafeDemo = async (role) => {
    const data = await apiRequest('/auth/demo-login', {
      method: 'POST',
      body: { role },
    });
    persist(data.user, data.token, 'api');
    return data.user;
  };

  const enterSimulatedPreview = (role = 'admin') => {
    const persona =
      SIMULATED_PERSONAS.find((p) => p.role === role) || SIMULATED_PERSONAS[0];
    persist(persona, null, 'simulated');
    return persona;
  };

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
    setToken(null);
  };

  const can = (...allowedRoles) => {
    if (!user) return false;
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        mode,
        isAuthenticated: Boolean(user),
        loginWithCredentials,
        loginWithSafeDemo,
        enterSimulatedPreview,
        logout,
        can,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
