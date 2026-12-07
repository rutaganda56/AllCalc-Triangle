import { useSyncExternalStore } from 'react';

const darkModeQuery = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void) {
  const mediaQuery = window.matchMedia(darkModeQuery);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
}

function getSnapshot() {
  return window.matchMedia(darkModeQuery).matches ? 'dark' : 'light';
}

function getServerSnapshot() {
  return 'light';
}

export function useColorScheme() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
