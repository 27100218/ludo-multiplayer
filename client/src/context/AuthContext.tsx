

import React, { createContext, useContext, useState, useEffect } from "react";

interface AuthUser {
  userId: string;
  username: string;
  coins: number;
}

interface AuthContextType {
  user: AuthUser | null;
  login: (user: AuthUser) => void;
  logout: () => void;
  updateCoins: (coins: number) => void;
}

// Create the context with a default value of null 
const AuthContext = createContext<AuthContextType | null>(null);



function saveUserCookie(user: AuthUser): void {
  document.cookie = `ludo_user=${encodeURIComponent(JSON.stringify(user))}; path=/; max-age=86400`; // 1 day
}

function getUserFromCookie(): AuthUser | null {
  const match = document.cookie.match(/(?:^|;\s*)ludo_user=([^;]*)/);
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match[1]));
  } catch {
    return null;
  }
}

function clearUserCookie(): void {
  document.cookie = "ludo_user=; path=/; max-age=0";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Try to restore user from cookie on first render
  const [user, setUser] = useState<AuthUser | null>(() => getUserFromCookie());

  const login = (newUser: AuthUser) => {
    setUser(newUser);
    saveUserCookie(newUser);
  };

  const logout = () => {
    setUser(null);
    clearUserCookie();
  };

  const updateCoins = (coins: number) => {
    if (!user) return;
    const updated = { ...user, coins };
    setUser(updated);
    saveUserCookie(updated);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateCoins }}>
      {children}
    </AuthContext.Provider>
  );
}


export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
