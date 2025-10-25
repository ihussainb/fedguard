"use client";

import { useState } from "react";
import { LoginScreen } from "@/components/login-screen";
import { MainLayout } from "@/components/main-layout";

export default function App() {
  const [user, setUser] = useState<any>(null);

  const handleLogin = (email: string, password: string) => {
    const username = email.split('@')[0];
    if (username.toLowerCase().includes("admin")) {
      setUser({ role: "admin", full_name: "System Administrator", username });
    } else {
      const bankName = `Bank ${username.replace('bank', '').toUpperCase()}`;
      setUser({ role: "bank", full_name: `${bankName} Operator`, username, bank_name: bankName });
    }
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <MainLayout
      user={user}
      onLogout={handleLogout}
    />
  );
}