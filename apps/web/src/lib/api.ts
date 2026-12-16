/**
 * API client — real backend edition.
 *
 * The original file used openapi-fetch with a typed contract that matched a
 * planned NestJS backend. The actual backend is an Express app with a
 * different API shape. This file keeps the same public surface:
 *   - `api`         — object with GET, POST, PATCH, DELETE methods
 *   - `ApiError`    — error class screens catch
 *   - `unwrap`      — turns a call result into data or throws ApiError
 *
 * Under the hood, every api.GET / api.POST / … call goes through the
 * `backend.ts` service layer which speaks to the real endpoints.
 *
 * Not every contract path is mapped. Unmapped paths return a 501 ApiError
 * so the app surfaces them clearly instead of crashing.
 */

import {
  loginUser,
  registerUser,
  getColdRooms,
  getColdRoom,
  getCustomerBookings,
  getCustomerBooking,
  createBooking,
  getMerchantColdRooms,
  createColdRoom,
  setColdRoomStatus,
  getMerchantBookings,
  decideMerchantBooking,
  getNotifications,
  getNotificationUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  getColdRoomReviews,
  submitReview,
  getCustomerReviews,
  getAdminDashboard,
  getAdminUsers,
  approveMerchant,
  approveTransporter,
  setUserStatus,
  getAdminActivityLogs,
  getTransporterVehicles,
  registerVehicle,
  setVehicleAvailability,
  getCustomerTransportRequests,
  createTransportRequest,
  getTransporterRequests,
  acceptTransportRequest,
  updateDeliveryStatus,
  persistMe,
  readPersistedMe,
  clearPersistedMe,
  ApiCallError,
} from './backend';
import { clearTokens, getAccessToken, setTokens } from './auth';
import type { FrontendBooking, FrontendStationaryResult, FrontendUnit } from './backend';
import type { ApiErrorBody, ProduceType, QuoteResponse } from './types';

// ---------------------------------------------------------------- ApiError

function toErrorBody(status: number, message: string): ApiErrorBody {
  const errorCode: ApiErrorBody['error'] = status === 401 ? 'UNAUTHORIZED'
    : status === 403 ? 'FORBIDDEN'
    : status === 404 ? 'NOT_FOUND'
    : status === 409 ? 'CONFLICT'
    : status === 422 ? 'VALIDATION_FAILED'
    : status >= 500 ? 'INTERNAL_ERROR'
    : 'BAD_REQUEST';
  return { statusCode: status, error: errorCode, message };
}
export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }

  /** Field errors keyed by field name, for forms. */
  get fieldErrors(): Record<string, string> {
    return Object.fromEntries((this.body.details ?? []).map((d) => [d.field, d.message]));
  }
}

// ---------------------------------------------------------------- unwrap

/**
 * Turns a call result into data, or throws ApiError.
 * Compatible with the original signature: accepts a Promise of { data?, error?, response }.
 */
export async function unwrap<T>(
  call: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await call;
  if (!response.ok) {
    const msg = (error as { message?: string } | null)?.message ?? `HTTP ${response.status}`;
    throw new ApiError(response.status, toErrorBody(response.status, msg));
  }
  return data as T;
}

// ---------------------------------------------------------------- Fake response helper

/**
 * Wraps a backend.ts call so it looks like an openapi-fetch response.
 * This lets existing `unwrap(api.GET(...))` calls work unchanged.
 */
function wrap<T>(promise: Promise<T>): Promise<{ data?: T; error?: unknown; response: Response }> {
  return promise
    .then((data) => ({
      data,
      response: new Response(null, { status: 200 }),
    }))
    .catch((err) => {
      const status = err instanceof ApiCallError ? err.status : 500;
      const message = err instanceof Error ? err.message : 'Unknown error';
      return {
        error: { message },
        response: new Response(null, { status }),
      };
    });
}

// ---------------------------------------------------------------- api proxy

type CallOptions = {
  params?: {
    path?: Record<string, string>;
    query?: Record<string, unknown>;
  };
  body?: unknown;
};

type CallResult<T> = Promise<{ data?: T; error?: unknown; response: Response }>;

/** Resolves a path template like '/units/{id}' with params.path values. */
function resolvePath(path: string, params?: CallOptions['params']): string {
  if (!params?.path) return path;
  return Object.entries(params.path).reduce(
    (p, [k, v]) => p.replace(`{${k}}`, encodeURIComponent(v)),
    path,
  );
}

function notImplemented(path: string) {
  return Promise.resolve({
    error: { message: `Not implemented: ${path}` },
    response: new Response(null, { status: 501 }),
  });
}

type PageResult<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number };
};

function GET(path: '/produce-types', options?: CallOptions): CallResult<{ data: ProduceType[] }>;
function GET(path: '/units/search/stationary', options?: CallOptions): CallResult<PageResult<FrontendStationaryResult>>;
function GET(path: '/units/{id}', options?: CallOptions): CallResult<FrontendUnit>;
function GET(path: '/bookings', options?: CallOptions): CallResult<PageResult<FrontendBooking>>;
function GET(path: '/bookings/{id}', options?: CallOptions): CallResult<FrontendBooking>;
function GET(path: '/owner/units', options?: CallOptions): CallResult<PageResult<FrontendUnit>>;
function GET(path: '/owner/bookings', options?: CallOptions): CallResult<PageResult<FrontendBooking>>;
function GET(path: '/owner/bookings/{id}', options?: CallOptions): CallResult<FrontendBooking>;
function GET(path: string, options?: CallOptions): CallResult<unknown>;
function GET(path: string, options?: CallOptions): CallResult<unknown> {
  const resolved = resolvePath(path, options?.params);
  const q = options?.params?.query;

  switch (true) {
    // Auth / session
    case resolved === '/me': {
      const user = readPersistedMe();
      if (!user || !getAccessToken()) {
        return Promise.resolve({ error: { message: 'Not authenticated' }, response: new Response(null, { status: 401 }) });
      }
      const me = {
        user: { ...user },
        onboarding: {
          phoneVerified: false,
          profileDone: user.role === 'OWNER',
          payoutDone: false,
          firstUnitDone: false,
        },
      };
      return Promise.resolve({ data: me, response: new Response(null, { status: 200 }) });
    }

    // Cold room discovery
    case resolved === '/units/search/stationary':
      return wrap(
        getColdRooms().then((results) => {
          // Filter by text search if place name is in query
          const kg = Number(q?.quantityKg ?? 0);
          const filtered = kg > 0 ? results.filter((r) => r.unit.capacityKg >= kg) : results;
          return { data: filtered, meta: { page: 1, limit: filtered.length, total: filtered.length } };
        }),
      );

    case resolved.startsWith('/units/') && !resolved.includes('/availability') && !resolved.includes('/readings') && !resolved.includes('/search'):
      return wrap(getColdRoom(resolved.replace('/units/', '')));

    // Produce types — not in backend, return a minimal static list
    case resolved === '/produce-types':
      return Promise.resolve({
        data: {
          data: [
            { id: 'tomato', name: 'Tomato', safeRange: { tempMinC: 10, tempMaxC: 13 } },
            { id: 'pepper', name: 'Pepper', safeRange: { tempMinC: 7, tempMaxC: 10 } },
            { id: 'yam', name: 'Yam', safeRange: { tempMinC: 12, tempMaxC: 16 } },
            { id: 'potato', name: 'Potato', safeRange: { tempMinC: 4, tempMaxC: 8 } },
            { id: 'onion', name: 'Onion', safeRange: { tempMinC: 2, tempMaxC: 5 } },
            { id: 'cassava', name: 'Cassava', safeRange: { tempMinC: 10, tempMaxC: 15 } },
            { id: 'maize', name: 'Maize', safeRange: { tempMinC: 5, tempMaxC: 10 } },
            { id: 'general', name: 'General produce', safeRange: { tempMinC: 2, tempMaxC: 15 } },
          ],
        },
        response: new Response(null, { status: 200 }),
      });

    // Bookings (farmer/customer)
    case resolved === '/bookings':
      return wrap(getCustomerBookings());

    case resolved.startsWith('/bookings/') && !resolved.includes('/cancel') && !resolved.includes('/pay') && !resolved.includes('/confirm') && !resolved.includes('/rating'):
      return wrap(getCustomerBooking(resolved.replace('/bookings/', '')));

    // Reviews for a cold room (public)
    case resolved.match(/^\/cold-rooms\/[^/]+\/reviews$/) !== null: {
      const coldRoomId = resolved.split('/')[2]!;
      return wrap(getColdRoomReviews(coldRoomId));
    }

    // Farmer/customer reviews
    case resolved === '/customer/reviews':
      return wrap(getCustomerReviews().then((data) => ({ data })));

    // Notifications
    case resolved === '/notifications':
      return wrap(getNotifications().then((data) => ({ data })));

    case resolved === '/notifications/unread-count':
      return wrap(getNotificationUnreadCount().then((count) => ({ data: { unreadCount: count } })));

    // Owner/merchant units
    case resolved === '/owner/units':
      return wrap(
        getMerchantColdRooms().then((units) => ({ data: units, meta: { page: 1, limit: units.length, total: units.length } })),
      );

    // Owner bookings
    case resolved === '/owner/bookings':
      return wrap(getMerchantBookings());

    // Single owner booking
    case resolved.startsWith('/owner/bookings/') && !resolved.includes('/accept') && !resolved.includes('/reject') && !resolved.includes('/check') && !resolved.includes('/trip') && !resolved.includes('/lookup'):
      return wrap(
        getMerchantBookings().then((result) => {
          const bookingId = resolved.replace('/owner/bookings/', '');
          const found = result.data.find((b) => b.id === bookingId);
          if (!found) throw new ApiCallError(404, { success: false, message: 'Booking not found' });
          return found;
        }),
      );

    // Admin
    case resolved === '/admin/overview':
      return wrap(
        getAdminDashboard().then((d) => ({
          units: { stationary: d.coldRooms.total, mobile: 0, pendingReview: 0 },
          farmers: (d.users.byRole.find((r) => r.role === 'CUSTOMER')?._count._all) ?? 0,
          bookings: { active: (d.bookings.find((b) => b.status === 'ACTIVE')?._count._all) ?? 0 },
          money: { held: { amount: 0, currency: 'NGN' } },
          devices: { offline: 0 },
          openAlerts: { warning: 0, critical: 0 },
          pendingApprovals: d.approvals.pendingMerchants + d.approvals.pendingTransporters,
        })),
      );

    case resolved === '/admin/users' || resolved === '/admin/owners':
      return wrap(getAdminUsers().then((u) => ({ data: u })));

    case resolved === '/admin/activity-logs':
      return wrap(getAdminActivityLogs().then((data) => ({ data })));

    // Transporter vehicles
    case resolved === '/transporter/vehicles':
      return wrap(getTransporterVehicles().then((data) => ({ data })));

    // Transport requests (customer)
    case resolved === '/customer/transport-requests':
      return wrap(getCustomerTransportRequests().then((data) => ({ data })));

    // Transport requests (transporter)
    case resolved === '/transporter/requests':
      return wrap(getTransporterRequests().then((data) => ({ data })));

    default:
      return notImplemented(resolved);
  }
}

function POST(path: '/bookings/quote', options?: CallOptions): CallResult<QuoteResponse>;
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
function POST(path: string, options?: CallOptions): CallResult<any>;
function POST(path: string, options?: CallOptions): CallResult<any> {
  const resolved = resolvePath(path, options?.params);
  const body = options?.body as Record<string, unknown> | undefined;

  switch (true) {
    case resolved === '/auth/login': {
      const identifier = String(body?.identifier ?? body?.phone ?? '');
      const password = String(body?.password ?? '');
      return wrap(
        loginUser(identifier, password).then((result) => {
          setTokens({ accessToken: result.accessToken, token: result.token });
          persistMe(result.user);
          return result;
        }),
      );
    }

    case resolved === '/auth/register': {
      return wrap(
        registerUser({
          fullName: String(body?.fullName ?? ''),
          phone: body?.phone as string | undefined,
          email: body?.email as string | undefined,
          password: String(body?.password ?? ''),
          role: String(body?.role ?? 'FARMER'),
          businessName: body?.businessName as string | undefined,
        }).then((result) => {
          setTokens({ accessToken: result.accessToken, token: result.token });
          persistMe(result.user);
          return result;
        }),
      );
    }

    case resolved === '/auth/logout':
      clearTokens();
      clearPersistedMe();
      return Promise.resolve({ data: undefined, response: new Response(null, { status: 204 }) });

    // The backend currently supports published stationary cold rooms only.
    case resolved === '/owner/units': {
      const stationary = body?.stationary as {
        location?: { address?: string; state?: string; lga?: string };
        pricePerKgPerDay?: { amount?: number };
      } | undefined;
      const location = stationary?.location;
      const amountKobo = stationary?.pricePerKgPerDay?.amount;

      if (
        body?.type !== 'STATIONARY' ||
        body?.draft === true ||
        !location ||
        typeof amountKobo !== 'number' ||
        !Number.isFinite(amountKobo) ||
        amountKobo <= 0
      ) {
        return Promise.resolve({
          error: { message: 'Only published stationary cold rooms with a valid location and price are supported. Drafts and mobile units are not available yet.' },
          response: new Response(null, { status: 422 }),
        });
      }

      const address = [location.address, location.lga, location.state]
        .map((part) => String(part ?? '').trim())
        .filter(Boolean)
        .join(', ');
      const capacityKg = Number(body.capacityKg);

      if (address.length < 3 || !Number.isInteger(capacityKg) || capacityKg <= 0) {
        return Promise.resolve({
          error: { message: 'Enter a valid address and a whole-number capacity in kilograms.' },
          response: new Response(null, { status: 422 }),
        });
      }

      return wrap(createColdRoom({
        name: String(body.name ?? '').trim(),
        address,
        description: body.description ? String(body.description) : undefined,
        capacityKg,
        pricePerKgPerDay: amountKobo / 100,
      }));
    }

    // Booking quote — compute from cold room price
    case resolved === '/bookings/quote': {
      const coldRoomId = String(body?.unitId ?? body?.coldRoomId ?? '');
      const quantityKg = Number(body?.quantityKg ?? 0);
      const startDate = String(body?.startDate ?? '');
      const endDate = String(body?.endDate ?? '');
      return wrap(
        getColdRoom(coldRoomId).then((unit) => {
          if (!unit.stationary) return { available: false, reason: 'Cold room not found.' };
          const days = Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86_400_000);
          if (days < 1) return { available: false, reason: 'Invalid dates.' };
          if (quantityKg > unit.capacityKg) return { available: false, reason: 'Insufficient capacity.' };
          const rate = unit.stationary.pricePerKgPerDay.amount;
          const total = { amount: quantityKg * days * rate, currency: 'NGN' as const };
          return {
            available: true,
            price: {
              lines: [{ label: `${quantityKg} kg × ${days} days × ${(rate / 100).toFixed(2)}`, amount: total }],
              total,
            },
          };
        }),
      );
    }

    // Booking creation
    case resolved === '/bookings': {      const input = {
        coldRoomId: String(body?.unitId ?? body?.coldRoomId ?? ''),
        quantityKg: Number(body?.quantityKg ?? 0),
        startDate: String(body?.startDate ?? ''),
        endDate: String(body?.endDate ?? ''),
      };
      return wrap(createBooking(input));
    }

    // Payment — not implemented in this backend. Return a 501 so the
    // BookReviewPage navigates to the booking with payError=true.
    case resolved.match(/^\/bookings\/[^/]+\/pay$/) !== null:
      return Promise.resolve({
        error: { message: 'Payment is not yet available. Your booking has been created and is awaiting merchant approval.' },
        response: new Response(null, { status: 501 }),
      });

    // Cancel booking — not implemented in backend as a customer endpoint.
    case resolved.match(/^\/bookings\/[^/]+\/cancel$/) !== null:
      return Promise.resolve({
        error: { message: 'Booking cancellation is not yet available. Please contact support.' },
        response: new Response(null, { status: 501 }),
      });

    // Confirm delivery — not implemented in backend as a customer endpoint.
    case resolved.match(/^\/bookings\/[^/]+\/confirm-delivery$/) !== null:
      return Promise.resolve({
        error: { message: 'Delivery confirmation is not yet available.' },
        response: new Response(null, { status: 501 }),
      });

    // Reviews
    case resolved === '/customer/reviews':      return wrap(submitReview(body as { coldRoomId: string; rating: number; comment?: string }));

    // Notifications
    case resolved.match(/^\/notifications\/[^/]+\/read$/) !== null: {
      const notifId = resolved.split('/')[2]!;
      return wrap(markNotificationRead(notifId).then(() => ({ message: 'Marked as read' })));
    }

    case resolved === '/notifications/read-all':
      return wrap(markAllNotificationsRead().then(() => ({ message: 'All marked as read' })));

    // Merchant booking decision (re-routed as POST for accept/reject)
    case resolved.match(/^\/owner\/bookings\/[^/]+\/accept$/) !== null: {
      const bookingId = resolved.split('/')[3]!;
      return wrap(decideMerchantBooking(bookingId, 'APPROVED'));
    }

    case resolved.match(/^\/owner\/bookings\/[^/]+\/reject$/) !== null: {
      const bookingId = resolved.split('/')[3]!;
      return wrap(decideMerchantBooking(bookingId, 'REJECTED'));
    }

    // Vehicle registration
    case resolved === '/transporter/vehicles':
      return wrap(registerVehicle(body as { vehicleNumber: string; vehicleType: string; capacityKg: number }));

    // Transport request creation (customer)
    case resolved === '/customer/transport-requests':
      return wrap(createTransportRequest(body as { pickupLocation: string; deliveryLocation: string; quantityKg: number; pickupDate: string }));

    // Accept transport request (transporter)
    case resolved.match(/^\/transporter\/requests\/[^/]+\/accept$/) !== null: {
      const requestId = resolved.split('/')[3]!;
      return wrap(acceptTransportRequest(requestId, String(body?.vehicleId ?? '')));
    }

    // Owner check-in and check-out — not in backend, return friendly error
    case resolved.match(/^\/owner\/bookings\/[^/]+\/check-in$/) !== null:
    case resolved.match(/^\/owner\/bookings\/[^/]+\/check-out$/) !== null:
    case resolved.match(/^\/owner\/bookings\/[^/]+\/trip-stage$/) !== null:
      return Promise.resolve({
        error: { message: 'Check-in/check-out workflow is not yet available in this version.' },
        response: new Response(null, { status: 501 }),
      });

    // Admin approvals
    case resolved.match(/^\/admin\/owners\/[^/]+\/approve$/) !== null: {      const ownerId = resolved.split('/')[3]!;
      return wrap(approveMerchant(ownerId));
    }

    case resolved.match(/^\/admin\/transporters\/[^/]+\/approve$/) !== null: {
      const transporterId = resolved.split('/')[3]!;
      return wrap(approveTransporter(transporterId));
    }

    default:
      return notImplemented(resolved);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function PATCH(path: string, options?: CallOptions): CallResult<any> {
  const resolved = resolvePath(path, options?.params);
  const body = options?.body as Record<string, unknown> | undefined;

  switch (true) {
    case resolved === '/me':
      // Profile update — backend supports PATCH /api/admin/users/:id or we update what we can.
      // For now update local persisted data only.
      return wrap(
        Promise.resolve().then(() => {
          const me = readPersistedMe();
          if (!me) throw new ApiCallError(401, { success: false, message: 'Not authenticated' });
          const updated = { ...me, ...(body?.fullName ? { fullName: String(body.fullName) } : {}), ...(body?.email ? { email: String(body.email) } : {}) };
          persistMe(updated);
          return updated;
        }),
      );

    // Notifications mark-read (also handled via POST above but some screens use PATCH)
    case resolved.match(/^\/notifications\/[^/]+\/read$/) !== null: {
      const notifId = resolved.split('/')[2]!;
      return wrap(markNotificationRead(notifId).then(() => ({ message: 'Marked as read' })));
    }

    case resolved === '/notifications/read-all':
      return wrap(markAllNotificationsRead().then(() => ({ message: 'All marked as read' })));

    // Cold room status (merchant)
    case resolved.match(/^\/owner\/units\/[^/]+\/pause$/) !== null: {
      const unitId = resolved.split('/')[3]!;
      return wrap(setColdRoomStatus(unitId, false).then(() => ({ id: unitId })));
    }

    case resolved.match(/^\/owner\/units\/[^/]+\/resume$/) !== null: {
      const unitId = resolved.split('/')[3]!;
      return wrap(setColdRoomStatus(unitId, true).then(() => ({ id: unitId })));
    }

    // Vehicle availability
    case resolved.match(/^\/transporter\/vehicles\/[^/]+\/availability$/) !== null: {
      const vehicleId = resolved.split('/')[3]!;
      return wrap(setVehicleAvailability(vehicleId, body?.isAvailable as boolean ?? true).then(() => ({})));
    }

    // Delivery status update
    case resolved.match(/^\/transporter\/deliveries\/[^/]+\/status$/) !== null: {
      const deliveryId = resolved.split('/')[3]!;
      return wrap(updateDeliveryStatus(deliveryId, body?.status as 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED', body?.notes as string | undefined).then(() => ({})));
    }

    // Admin user status
    case resolved.match(/^\/admin\/users\/[^/]+\/status$/) !== null: {
      const userId = resolved.split('/')[3]!;
      return wrap(setUserStatus(userId, body?.isActive as boolean ?? true));
    }

    default:
      return notImplemented(resolved);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function DELETE(path: string, _options?: CallOptions): CallResult<any> {
  return notImplemented(`DELETE ${path}`);
}

export const api = { GET, POST, PATCH, DELETE } as const;

// Re-export ApiCallError as well for screens that might import it
export { ApiCallError };
