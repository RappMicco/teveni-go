import { useEffect, useState } from "react";

const KEY = "tg_admin_theme";

// Unang beses: sundin ang setting ng device (light o dark). Pagkatapos, tandaan ang pinili.
const initialTheme = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // naka-block ang storage: gamitin ang default
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export const useAdminTheme = () => {
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // ayos lang: gagana pa rin habang bukas ang page
    }
  }, [theme]);

  const toggle = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  return { theme, isDark: theme === "dark", toggle };
};
