// Keep the demo session token only for the current browser tab.
const TOKEN_KEY = 'northstar.accessToken';

export function saveAccessToken(token: string): void {
  if (typeof window !== 'undefined') window.sessionStorage.setItem(TOKEN_KEY, token);
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function clearAccessToken(): void {
  if (typeof window !== 'undefined') window.sessionStorage.removeItem(TOKEN_KEY);
}
