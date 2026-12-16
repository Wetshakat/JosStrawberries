/**
 * Token storage for the JOS Strawberries backend.
 *
 * The backend issues a single JWT (7-day expiry, no refresh token endpoint).
 * We store it in localStorage so page reloads keep the user signed in, and
 * also keep an in-memory copy for quick synchronous access.
 *
 * The old contract expected separate accessToken + refreshToken. We preserve
 * the same public API (setTokens, getAccessToken, clearTokens, endSession) so
 * no screen code needs to change.
 */

const TOKEN_KEY = 'jsg.token';

// In-memory copy. Set from localStorage on first read.
let cachedToken: string | null = null;

export function getAccessToken(): string | null {
  if (cachedToken) return cachedToken;
  const stored = localStorage.getItem(TOKEN_KEY);
  if (stored) cachedToken = stored;
  return cachedToken;
}

/** No refresh token exists in this backend. Returns null always. */
export function getRefreshToken(): string | null {
  return null;
}

/**
 * Save tokens after login / register.
 * The contract shape has { accessToken, refreshToken } but the backend only
 * sends one token. We accept both shapes.
 */
export function setTokens(tokens: { accessToken?: string; refreshToken?: string; token?: string }) {
  const t = tokens.accessToken ?? tokens.token ?? '';
  if (!t) return;
  cachedToken = t;
  localStorage.setItem(TOKEN_KEY, t);
}

export function clearTokens() {
  cachedToken = null;
  localStorage.removeItem(TOKEN_KEY);
}

const logoutListeners = new Set<() => void>();

/** Runs when the session ends (token expired / invalid). Returns an unsubscribe function. */
export function onSessionEnded(listener: () => void) {
  logoutListeners.add(listener);
  return () => {
    logoutListeners.delete(listener);
  };
}

export function endSession() {
  clearTokens();
  logoutListeners.forEach((l) => l());
}
