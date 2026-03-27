import { useState, useEffect, useCallback } from 'react';

export type PollInterval = 5000 | 10000 | 15000 | 30000 | 60000;

export function useSettings() {
  const [pollInterval, setPollInterval] = useState<PollInterval>(10000);

  useEffect(() => {
    const load = async () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          const result = await chrome.storage.local.get('pollInterval');
          if (result.pollInterval) setPollInterval(result.pollInterval as PollInterval);
        } else {
          const saved = localStorage.getItem('mlb-pollInterval');
          if (saved) setPollInterval(Number(saved) as PollInterval);
        }
      } catch {
        const saved = localStorage.getItem('mlb-pollInterval');
        if (saved) setPollInterval(Number(saved) as PollInterval);
      }
    };
    load();
  }, []);

  const updatePollInterval = useCallback((interval: PollInterval) => {
    setPollInterval(interval);
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.set({ pollInterval: interval });
      }
    } catch { /* ignore */ }
    localStorage.setItem('mlb-pollInterval', String(interval));
  }, []);

  return { pollInterval, updatePollInterval };
}
