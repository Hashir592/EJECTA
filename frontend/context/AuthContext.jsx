"use client";
// Lab 10 (TaskFlow): Context API (createContext -> Provider -> useContext).
// Holds the signed-in user once, so any component can read it without prop drilling.
import { createContext, useContext, useEffect, useState } from "react";
import { api, saveToken, clearToken, getToken } from "@/lib/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { email, role } or null
  const [loading, setLoading] = useState(true); // true until we know if a token is valid

  // On first load: if a token is saved, ask the backend who it belongs to (GET /me).
  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api("me")
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  // OAuth2 password flow: /token expects form data with "username" and "password".
  async function login(email, password) {
    const data = await api("token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ username: email, password }),
    });
    saveToken(data.access_token);
    setUser({ email: data.email, role: data.role });
  }

  async function register(email, password) {
    await api("register", { method: "POST", body: JSON.stringify({ email, password }) });
    await login(email, password);
  }

  // Forget the token and do a full page load of "/" (this also resets all React state).
  // We don't call setUser(null) first: that would make <ProtectedRoute> redirect to /login.
  function logout() {
    clearToken();
    window.location.assign("/");
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook: components call useAuth() instead of useContext(AuthContext).
export function useAuth() {
  return useContext(AuthContext);
}
