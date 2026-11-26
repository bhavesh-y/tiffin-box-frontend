import { createContext, useContext, useState, useCallback, useRef } from "react";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => read("tb_user"));
  const refreshPromiseRef = useRef(null);

  const saveSession = (data) => {
    if (data.accessToken) localStorage.setItem("tb_access", data.accessToken);
    if (data.refreshToken) localStorage.setItem("tb_refresh", data.refreshToken);
    if (data.user) {
      localStorage.setItem("tb_user", JSON.stringify(data.user));
      setUser(data.user);
    }
  };

  const clearSession = () => {
    ["tb_access", "tb_refresh", "tb_user"].forEach((k) => localStorage.removeItem(k));
    setUser(null);
  };

  // In production (Netlify), default to your live Render backend unless overridden by VITE_API_URL
  const PROD_BACKEND_URL = "https://tiffin-box-backend-9kwi.onrender.com";
  const API_ROOT = (
    import.meta.env.VITE_API_URL ||
    (import.meta.env.PROD ? PROD_BACKEND_URL : "")
  ).replace(/\/$/, "");
  const apiBase = API_ROOT ? `${API_ROOT}/api` : "/api";

  const raw = (path, { method = "GET", body, token } = {}) =>
    fetch(apiBase + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

  const parse = async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Something went wrong");
    return data;
  };

  // Deduplicated refresh function so parallel requests don't invalidate each other
  const refreshTokens = async () => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;
    const refreshToken = localStorage.getItem("tb_refresh");
    if (!refreshToken) return null;

    refreshPromiseRef.current = (async () => {
      try {
        const r = await raw("/auth/refresh", {
          method: "POST",
          body: { refreshToken },
        });
        if (r.ok) {
          const data = await r.json();
          saveSession(data);
          return data.accessToken;
        } else {
          clearSession();
          return null;
        }
      } catch {
        return null;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    return refreshPromiseRef.current;
  };

  // fetch wrapper: attaches the access token and silently refreshes it once on 401
  const api = useCallback(async (path, opts = {}) => {
    let token = localStorage.getItem("tb_access");
    let res = await raw(path, { ...opts, token });

    if (res.status === 401 && localStorage.getItem("tb_refresh")) {
      const newToken = await refreshTokens();
      if (newToken) {
        res = await raw(path, { ...opts, token: newToken });
      } else {
        clearSession();
        throw new Error("Session expired. Please log in again.");
      }
    }
    return parse(res);
  }, []);

  const login = async (email, password) =>
    saveSession(await parse(await raw("/auth/login", { method: "POST", body: { email, password } })));

  const register = async (form) =>
    saveSession(await parse(await raw("/auth/register", { method: "POST", body: form })));

  const logout = async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    clearSession();
  };

  return (
    <AuthContext.Provider value={{ user, api, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
