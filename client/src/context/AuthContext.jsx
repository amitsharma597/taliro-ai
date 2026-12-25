import { useState, useEffect, useCallback } from "react";
import { AuthContext } from "./useAuth";
import {
  getToken,
  setToken,
  clearToken,
  setUnauthorizedHandler,
  signupUser,
  loginUser,
  getCurrentUser,
} from "../services/api";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getToken()));
  const [authError, setAuthError] = useState("");

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setAuthError("");
  }, []);

  // Used by the "Try Again" button (event handler, not an effect)
  const retryAuth = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setAuthError("");
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    setAuthError("");

    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      if (error.status === 401) {
        clearToken();
        setUser(null);
        setAuthError("");
      } else {
        setAuthError(
          error.message && error.message !== "Failed to fetch"
            ? error.message
            : "Unable to connect to the server. Please try again.",
        );
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);

    let cancelled = false;

    if (getToken()) {
      getCurrentUser()
        .then((currentUser) => {
          if (cancelled) return;
          setUser(currentUser);
          setAuthError("");
        })
        .catch((error) => {
          if (cancelled) return;

          if (error.status === 401) {
            clearToken();
            setUser(null);
            setAuthError("");
          } else {
            setAuthError(
              error.message && error.message !== "Failed to fetch"
                ? error.message
                : "Unable to connect to the server. Please try again.",
            );
          }
        })
        .finally(() => {
          if (!cancelled) {
            setAuthLoading(false);
          }
        });
    }

    return () => {
      cancelled = true;
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password });
    setToken(data.token);
    setAuthError("");
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(async ({ name, email, password }) => {
    const data = await signupUser({ name, email, password });
    setToken(data.token);
    setAuthError("");
    setUser(data.user);
    return data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        authError,
        retryAuth,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
