// One place to read build-time settings. See .env.example.

const trimSlash = (url: string) => url.replace(/\/+$/, '');

// The demo build (`npm run build:demo`) always uses mock data.
const demo = import.meta.env.MODE === 'demo';

// The real backend mounts at /api (not /api/v1).
// We keep VITE_API_BASE_URL as the base so the value in .env just needs to be
// the host: https://josstrawberries.onrender.com
// The backend service layer appends /api/ paths itself.
export const env = {
  apiBaseUrl: trimSlash(import.meta.env.VITE_API_BASE_URL ?? (demo ? '' : 'https://josstrawberries.onrender.com')),
  socketUrl: trimSlash(import.meta.env.VITE_SOCKET_URL ?? (import.meta.env.VITE_API_BASE_URL ?? 'https://josstrawberries.onrender.com')),
  useMocks: demo || import.meta.env.VITE_USE_MOCKS === 'true',
};
