import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { apiGet, apiPut } from '@/lib/api';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({ theme: 'light', toggleTheme: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    let mounted = true;
    apiGet<{ theme: Theme }>('/preferences/theme')
      .then(data => {
        if (mounted && (data.theme === 'light' || data.theme === 'dark')) setTheme(data.theme);
      })
      .catch(() => {
        // MySQL-backed API is the source of truth. Keep light as safe fallback if the API is offline.
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    apiPut('/preferences/theme', { theme }).catch((): void => undefined);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
