import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Theme = 'dark' | 'light';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({ theme: 'dark', toggleTheme: () => { /* noop */ } });

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    // Load from chrome.storage or localStorage
    const load = async () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          const result = await chrome.storage.local.get('theme');
          if (result.theme === 'light' || result.theme === 'dark') setTheme(result.theme as Theme);
        } else {
          const saved = localStorage.getItem('mlb-theme');
          if (saved === 'light' || saved === 'dark') setTheme(saved);
        }
      } catch {
        const saved = localStorage.getItem('mlb-theme');
        if (saved === 'light' || saved === 'dark') setTheme(saved);
      }
    };
    load();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
    // Persist
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.set({ theme });
      }
    } catch { /* ignore */ }
    localStorage.setItem('mlb-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
