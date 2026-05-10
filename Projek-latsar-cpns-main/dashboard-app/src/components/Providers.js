// file: src/components/Providers.js
"use client";
import { SessionProvider } from "next-auth/react";
import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext();

export default function Providers({ children }) {
  const [theme, setTheme] = useState("light");

  // Inisialisasi tema dari localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  return (
    <SessionProvider>
      <ThemeContext.Provider value={{ theme, toggleTheme }}>
        {children}
      </ThemeContext.Provider>
    </SessionProvider>
  );
}

export const useTheme = () => useContext(ThemeContext);