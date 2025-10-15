// frontend/src/app/page.tsx
"use client";

import { useState, useEffect } from "react";
import { LoginScreen } from "@/components/login-screen";
import { MainLayout } from "@/components/main-layout";
import { getSystemStatus } from "@/lib/api"; // Import the API function

export default function App() {
  const [user, setUser] = useState<{ role: "admin" | "node"; name: string; bankId?: string } | null>(null);
  const [systemState, setSystemState] = useState(null); // State to hold live backend data

  // --- Live Data Fetching ---
  useEffect(() => {
    // Fetch data immediately on component mount
    const fetchStatus = async () => {
      const status = await getSystemStatus();
      setSystemState(status);
    };
    fetchStatus();

    // Then, set up an interval to poll for updates every 3 seconds
    const interval = setInterval(fetchStatus, 3000);

    // Clean up the interval when the component unmounts
    return () => clearInterval(interval);
  }, []); // Empty dependency array means this runs once on mount

  const handleLogin = (email: string, password: string) => {
    if (email.toLowerCase().includes("admin")) {
      setUser({ role: "admin", name: "System Administrator", username: email, full_name: "System Administrator" });
    } else if (email.toLowerCase().includes("banka")) {
      setUser({ role: "bank", name: "Bank A Operator", username: email, full_name: "Bank A Operator", bank_name: "Bank A" });
    } else if (email.toLowerCase().includes("bankb")) {
      setUser({ role: "bank", name: "Bank B Operator", username: email, full_name: "Bank B Operator", bank_name: "Bank B" });
    } else if (email.toLowerCase().includes("bankc")) {
      setUser({ role: "bank", name: "Bank C Operator", username: email, full_name: "Bank C Operator", bank_name: "Bank C" });
    } else {
      // For other bank logins, default to bank C
      setUser({ role: "bank", name: "Bank Operator", username: email, full_name: "Bank Operator", bank_name: "Bank" });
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
      systemState={systemState} // Pass the live state down to the layout
    />
  );
}