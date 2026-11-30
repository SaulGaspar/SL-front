import React, { createContext, useEffect } from "react";

// La apariencia es la misma en todas las pantallas y dispositivos.
const LIGHT_THEME = Object.freeze({ darkMode: false });
export const ThemeContext = createContext(LIGHT_THEME);

export function ThemeProvider({ children }) {

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", "light");
    document.body.setAttribute("data-bs-theme", "light");
    document.documentElement.style.colorScheme = "light";
    document.body.classList.remove("dark-mode");
    try {
      localStorage.removeItem("sportlike-theme-preference");
      localStorage.removeItem("dark-mode");
      const preferences = JSON.parse(localStorage.getItem("config-app") || "{}") || {};
      document.body.dataset.reduceMotion = preferences.animaciones === false ? "true" : "false";
      if (Object.hasOwn(preferences, "darkMode")) {
        const { darkMode, ...remaining } = preferences;
        localStorage.setItem("config-app", JSON.stringify(remaining));
      }
    } catch {
      document.body.dataset.reduceMotion = "false";
    }
  }, []);

  return (
    <ThemeContext.Provider value={LIGHT_THEME}>
      {children}
    </ThemeContext.Provider>
  );
}
