import React, { createContext, useState, useMemo, useEffect } from "react";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { CssBaseline } from "@mui/material";

export const ThemeContext = createContext();

/**
 * Context Provider for managing the global Material-UI theme.
 * Allows toggling between light and dark modes, persisting the user's choice in localStorage.
 * Customizes the default MUI theme with custom typography, radius borders, and specific background tokens.
 * 
 * @param {Object} props - Contains the application children components.
 */
export const ThemeProviderComponent = ({ children }) => {
  const [themeMode, setThemeMode] = useState(() => {
    const savedTheme = localStorage.getItem("themeMode");
    return savedTheme !== null ? JSON.parse(savedTheme) : true; // default dark
  });

  useEffect(() => {
    localStorage.setItem("themeMode", JSON.stringify(themeMode));
  }, [themeMode]);

  const dynamicTheme = useMemo(() => createTheme({
    palette: {
      mode: themeMode ? 'dark' : 'light',
      primary: { main: '#0b5cff' },
      background: { 
        default: themeMode ? '#0d1117' : '#f0f2f5', 
        paper: themeMode ? '#161b22' : '#ffffff' 
      },
    },
    typography: { fontFamily: 'Inter, sans-serif' },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: '8px',
            textTransform: 'none',
            fontWeight: 600,
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: '8px',
            },
          },
        },
      },
    },
  }), [themeMode]);

  return (
    <ThemeContext.Provider value={{ themeMode, setThemeMode }}>
      <ThemeProvider theme={dynamicTheme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
};
