import { queryOptions } from '@tanstack/react-query';
import { ApiError } from './api';
import { readPersistedMe, clearPersistedMe } from './backend';
import { clearTokens, getAccessToken } from './auth';
import type { MeResponse } from './types';

/**
 * The logged-in user.
 * We reconstruct the /me response from the token + the user object persisted
 * at login/register time (the backend has no /me endpoint).
 * A 401 means nobody is logged in.
 */
export function meQuery() {
  return queryOptions({
    queryKey: ['me'],
    queryFn: () => fetchMe(),
    retry: false,
    staleTime: 30_000,
  });
}

async function fetchMe(): Promise<MeResponse> {
  const token = getAccessToken();
  const user = readPersistedMe();

  if (!token || !user) {
    throw new ApiError(401, { statusCode: 401, error: 'UNAUTHORIZED', message: 'Not authenticated' });
  }

  // Build the MeResponse shape the screens expect.
  const me: MeResponse = {
    user: user as MeResponse['user'],
    // Owners (MERCHANT) get minimal onboarding state.
    // All users are treated as having completed phone verification because
    // the backend issues a token immediately without OTP.
    ...(user.role === 'OWNER'
      ? {
          onboarding: {
            phoneVerified: false,
            profileDone: true,   // Skip onboarding steps — go straight to dashboard
            payoutDone: true,
            firstUnitDone: true,
          },
        }
      : {}),
  };

  return me;
}

export const isLoggedOut = (error: unknown) => error instanceof ApiError && error.status === 401;

/** Only allow paths inside this app, so a link cannot send people to another site. */
export function safeNext(next: string | null | undefined, fallback: string) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}

export const ownerPaths = {
  signUp: '/owner/sign-up',
  verify: '/owner/verify',
  unitTypes: '/owner/onboarding/what-you-have',
  business: '/owner/onboarding/business',
  payout: '/owner/onboarding/payout',
  firstUnit: '/owner/onboarding/first-unit',
  newUnit: '/owner/units/new',
  inReview: (unitId: string) => `/owner/units/${unitId}/in-review`,
  home: '/owner',
  bookings: '/owner/bookings',
  booking: (id: string) => `/owner/bookings/${id}`,
  checkIn: '/owner/check-in',
  units: '/owner/units',
  earnings: '/owner/earnings',
  account: '/owner/account',
};

/** Where an owner should go next, from their onboarding progress. */
export function ownerNextPath(me: MeResponse) {
  const o = me.onboarding;
  // Backend merchants skip onboarding; go straight to the owner home.
  if (!o || (o.profileDone && o.payoutDone && o.firstUnitDone)) return ownerPaths.home;
  if (!o.profileDone) return ownerPaths.unitTypes;
  if (!o.payoutDone) return ownerPaths.payout;
  if (!o.firstUnitDone) return ownerPaths.firstUnit;
  return ownerPaths.home;
}

/** Where to go right after log-in or register. */
export function homeFor(me: MeResponse, next?: string | null) {
  if (me.user.role === 'OWNER') {
    const step = ownerNextPath(me);
    return step === ownerPaths.home
      ? safeNext(next?.startsWith('/owner') ? next : null, step)
      : step;
  }
  if (me.user.role === 'ADMIN') return '/admin';
  if (me.user.role === 'TRANSPORTER') return '/transporter';
  // FARMER
  return safeNext(next, '/farmer/search');
}

/** Sign out: clear all stored credentials. */
export function clearSession() {
  clearTokens();
  clearPersistedMe();
}
