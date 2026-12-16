/**
 * Backend service layer.
 *
 * This module speaks directly to the JOS Strawberries Express backend.
 * It translates the backend's response shapes into the shapes the existing
 * frontend screens and query functions expect (the OpenAPI contract shapes).
 *
 * Role mapping:
 *   Backend CUSTOMER  →  Frontend FARMER
 *   Backend MERCHANT  →  Frontend OWNER
 *   Backend TRANSPORTER → Frontend TRANSPORTER (new, not in original contract)
 *   Backend ADMIN     →  Frontend ADMIN
 *
 * Booking status mapping:
 *   Backend PENDING   →  Frontend AWAITING_OWNER  (merchant must approve)
 *   Backend APPROVED  →  Frontend CONFIRMED
 *   Backend REJECTED  →  Frontend REJECTED
 *   Backend ACTIVE    →  Frontend IN_PROGRESS
 *   Backend COMPLETED →  Frontend COMPLETED
 */

import { env } from './env';
import { clearTokens, getAccessToken } from './auth';

// ---------------------------------------------------------------- Types

/** What the backend sends for every error response. */
export interface BackendError {
  success: false;
  message: string;
  errors?: unknown;
}

/** A backend API call that did not succeed. */
export class ApiCallError extends Error {
  readonly status: number;
  readonly body: BackendError;

  constructor(status: number, body: BackendError) {
    super(body.message);
    this.name = 'ApiCallError';
    this.status = status;
    this.body = body;
  }
}

// ---------------------------------------------------------------- Core fetch

const API = `${env.apiBaseUrl}/api`;

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: { noAuth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (!options.noAuth) {
    const token = getAccessToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (res.status === 401) {
    // Single-token strategy: 401 means logged out.
    clearTokens();
  }

  if (!res.ok) {
    let err: BackendError;
    try {
      err = (await res.json()) as BackendError;
    } catch {
      err = { success: false, message: `HTTP ${res.status}` };
    }
    throw new ApiCallError(res.status, err);
  }

  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

const get = <T>(path: string) => request<T>('GET', path);
const post = <T>(path: string, body?: unknown, opts?: { noAuth?: boolean }) =>
  request<T>('POST', path, body, opts ?? {});
const patch = <T>(path: string, body?: unknown) => request<T>('PATCH', path, body);

// ---------------------------------------------------------------- Role mapping

type BackendRole = 'CUSTOMER' | 'MERCHANT' | 'TRANSPORTER' | 'ADMIN';
type FrontendRole = 'FARMER' | 'OWNER' | 'TRANSPORTER' | 'ADMIN';

export function toFrontendRole(r: BackendRole): FrontendRole {
  if (r === 'CUSTOMER') return 'FARMER';
  if (r === 'MERCHANT') return 'OWNER';
  return r as FrontendRole;
}

export function toBackendRole(r: string): BackendRole {
  if (r === 'FARMER') return 'CUSTOMER';
  if (r === 'OWNER') return 'MERCHANT';
  return r as BackendRole;
}

// ---------------------------------------------------------------- Auth

export interface BackendUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: BackendRole;
  isActive: boolean;
  createdAt: string;
}

interface AuthResponseRaw {
  success: boolean;
  data: { user: BackendUser; token: string };
}

/** Shape the existing frontend expects from login/register. */
export interface FrontendAuthResult {
  user: {
    id: string;
    fullName: string;
    email?: string;
    phone?: string;
    role: FrontendRole;
    phoneVerified: boolean;
    createdAt: string;
  };
  /** Presented as accessToken so setTokens() works unchanged. */
  accessToken: string;
  refreshToken: string;
  token: string;
}

function adaptAuthResponse(raw: AuthResponseRaw): FrontendAuthResult {
  const u = raw.data.user;
  return {
    user: {
      id: u.id,
      fullName: u.fullName,
      email: u.email ?? undefined,
      // The backend may store a phone without the country prefix. We show it as-is.
      phone: u.phone ?? undefined,
      role: toFrontendRole(u.role),
      // Backend has no phone verification endpoint.
      phoneVerified: false,
      createdAt: u.createdAt,
    },
    accessToken: raw.data.token,
    refreshToken: '',      // No refresh token in this backend.
    token: raw.data.token,
  };
}

export async function loginUser(identifier: string, password: string): Promise<FrontendAuthResult> {
  const raw = await post<AuthResponseRaw>('/auth/login', { identifier, password }, { noAuth: true });
  return adaptAuthResponse(raw);
}

export interface RegisterInput {
  fullName: string;
  phone?: string;
  email?: string;
  password: string;
  role: string;           // Frontend role (FARMER, OWNER, TRANSPORTER)
  businessName?: string;
}

export async function registerUser(input: RegisterInput): Promise<FrontendAuthResult> {
  const raw = await post<AuthResponseRaw>('/auth/register', {
    fullName: input.fullName,
    email: input.email || undefined,
    phone: input.phone || undefined,
    password: input.password,
    role: toBackendRole(input.role),
    businessName: input.businessName || undefined,
  }, { noAuth: true });
  return adaptAuthResponse(raw);
}

// ---------------------------------------------------------------- Me (synthetic)

/**
 * Reconstruct a /me response from the stored user data.
 * The backend has no /me endpoint. We persist the user object at login/register
 * time and read it back here.
 */
const ME_KEY = 'jsg.me';

export function persistMe(user: FrontendAuthResult['user']) {
  localStorage.setItem(ME_KEY, JSON.stringify(user));
}

export function readPersistedMe() {
  const raw = localStorage.getItem(ME_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as FrontendAuthResult['user'];
  } catch {
    return null;
  }
}

export function clearPersistedMe() {
  localStorage.removeItem(ME_KEY);
}

// ---------------------------------------------------------------- Cold rooms

export interface BackendColdRoom {
  id: string;
  name: string;
  address: string;
  description: string | null;
  capacityKg: number;
  pricePerKgPerDay: number;  // Decimal from Prisma, comes as number in JSON
  isActive: boolean;
  merchantId: string;
  createdAt: string;
  updatedAt: string;
  merchant?: {
    businessName: string;
    businessAddress: string | null;
  };
}

/** Minimal Unit shape compatible with the frontend. */
export interface FrontendUnit {
  id: string;
  type: 'STATIONARY';
  name: string;
  ownerName: string;
  ownerId: string;
  status: 'ACTIVE' | 'PAUSED';
  capacityKg: number;
  produceTypeIds: string[];
  photos: string[];
  deviceId?: string;
  stationary: {
    location: {
      address: string;
      state: string;
      lga?: string;
      lat: number;
      lng: number;
    };
    pricePerKgPerDay: { amount: number; currency: 'NGN' };
  };
  createdAt: string;
}

export interface FrontendStationaryResult {
  unit: FrontendUnit;
  distanceKm: number;
  freeCapacityKg: number;
  total: { amount: number; currency: 'NGN' };
}

function adaptColdRoom(cr: BackendColdRoom): FrontendUnit {
  return {
    id: cr.id,
    type: 'STATIONARY',
    name: cr.name,
    ownerName: cr.merchant?.businessName ?? 'Unknown',
    ownerId: cr.merchantId,
    status: cr.isActive ? 'ACTIVE' : 'PAUSED',
    capacityKg: cr.capacityKg,
    // Backend has no produce type tracking yet.
    produceTypeIds: [],
    photos: [],
    deviceId: undefined,
    stationary: {
      location: {
        address: cr.address,
        state: extractState(cr.address),
        lat: 0,
        lng: 0,
      },
      pricePerKgPerDay: { amount: Math.round(Number(cr.pricePerKgPerDay) * 100), currency: 'NGN' },
    },
    createdAt: cr.createdAt,
  };
}

/** Pull the last comma-separated part as a rough state name. */
function extractState(address: string): string {
  const parts = address.split(',').map((s) => s.trim());
  return parts.at(-1) ?? address;
}

interface ColdRoomsListResponse {
  success: boolean;
  count: number;
  data: BackendColdRoom[];
}

export async function getColdRooms(): Promise<FrontendStationaryResult[]> {
  const res = await get<ColdRoomsListResponse>('/cold-rooms');
  return res.data.map((cr) => ({
    unit: adaptColdRoom(cr),
    distanceKm: 0,
    freeCapacityKg: cr.capacityKg,
    total: { amount: 0, currency: 'NGN' as const },
  }));
}

interface ColdRoomDetailResponse {
  success: boolean;
  data: BackendColdRoom & { storageUnits?: unknown[] };
}

export async function getColdRoom(id: string): Promise<FrontendUnit> {
  const res = await get<ColdRoomDetailResponse>(`/cold-rooms/${id}`);
  return adaptColdRoom(res.data);
}

// ---------------------------------------------------------------- Bookings (customer)

export interface BackendBooking {
  id: string;
  customerId: string;
  coldRoomId: string;
  quantityKg: number;
  startDate: string;
  endDate: string;
  totalPrice: string;   // Decimal serialised as string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'COMPLETED';
  createdAt: string;
  updatedAt: string;
  coldRoom?: {
    name: string;
    address: string;
    pricePerKgPerDay: number;
    merchant?: { businessName: string; userId?: string };
  };
  customer?: {
    farmName?: string;
    user?: { fullName: string; email?: string; phone?: string };
  };
}

/** Slim FrontendBooking shape understood by the existing screens. */
export interface FrontendBooking {
  id: string;
  code: string;
  type: 'STATIONARY';
  status: 'AWAITING_OWNER' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
  unit: { id: string; name: string; type: 'STATIONARY'; ownerName: string };
  farmer: { id: string; fullName: string; phone?: string };
  createdBy: 'FARMER';
  produceTypeId: string;
  quantityKg: number;
  stationary: { startDate: string; endDate: string; days: number };
  price: {
    lines: { label: string; amount: { amount: number; currency: 'NGN' } }[];
    total: { amount: number; currency: 'NGN' };
  };
  payment: { status: 'HELD' | 'UNPAID' | 'RELEASED' | 'REFUNDED'; method: 'ONLINE' };
  createdAt: string;
  updatedAt: string;
}

function mapBookingStatus(s: BackendBooking['status']): FrontendBooking['status'] {
  switch (s) {
    case 'PENDING':   return 'AWAITING_OWNER';
    case 'APPROVED':  return 'CONFIRMED';
    case 'ACTIVE':    return 'IN_PROGRESS';
    case 'REJECTED':  return 'REJECTED';
    case 'COMPLETED': return 'COMPLETED';
    default:          return 'AWAITING_OWNER';
  }
}

function mapPaymentStatus(_s: FrontendBooking['status']): FrontendBooking['payment']['status'] {
  // The backend has no payment integration. Never infer payment from booking status.
  return 'UNPAID';
}

function daysBetweenDates(a: string, b: string): number {
  return Math.ceil((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
}

function adaptBooking(b: BackendBooking): FrontendBooking {
  const days = daysBetweenDates(b.startDate, b.endDate);
  const totalKobo = Math.round(Number(b.totalPrice) * 100);
  const status = mapBookingStatus(b.status);
  return {
    id: b.id,
    // Backend has no booking code. Use a short fragment of the id.
    code: `JOS-${b.id.slice(0, 6).toUpperCase()}`,
    type: 'STATIONARY',
    status,
    unit: {
      id: b.coldRoomId,
      name: b.coldRoom?.name ?? 'Cold room',
      type: 'STATIONARY',
      ownerName: b.coldRoom?.merchant?.businessName ?? 'Owner',
    },
    farmer: {
      id: b.customerId,
      fullName: b.customer?.user?.fullName ?? 'You',
      phone: b.customer?.user?.phone,
    },
    createdBy: 'FARMER',
    produceTypeId: 'general',
    quantityKg: b.quantityKg,
    stationary: { startDate: b.startDate, endDate: b.endDate, days },
    price: {
      lines: [
        {
          label: `${b.quantityKg} kg × ${days} days`,
          amount: { amount: totalKobo, currency: 'NGN' },
        },
      ],
      total: { amount: totalKobo, currency: 'NGN' },
    },
    payment: {
      status: mapPaymentStatus(status),
      method: 'ONLINE',
    },
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  };
}

interface BookingsListResponse {
  success: boolean;
  count: number;
  data: BackendBooking[];
}

export async function getCustomerBookings(): Promise<{ data: FrontendBooking[]; meta: { page: number; limit: number; total: number } }> {
  const res = await get<BookingsListResponse>('/customer/bookings');
  const adapted = res.data.map((b) => adaptBooking(b));
  return { data: adapted, meta: { page: 1, limit: adapted.length, total: adapted.length } };
}


export async function getCustomerBooking(id: string): Promise<FrontendBooking> {
  // The backend has no single-booking endpoint for customers.
  // Fetch the list and find the one we need.
  const res = await get<BookingsListResponse>('/customer/bookings');
  const found = res.data.find((b) => b.id === id);
  if (!found) {
    throw new ApiCallError(404, { success: false, message: 'Booking not found' });
  }
  return adaptBooking(found);
}

export interface CreateBookingInput {
  coldRoomId: string;
  quantityKg: number;
  startDate: string;
  endDate: string;
}

interface CreateBookingResponse {
  success: boolean;
  data: BackendBooking;
}

export async function createBooking(input: CreateBookingInput): Promise<FrontendBooking> {
  const res = await post<CreateBookingResponse>('/customer/bookings', input);
  return adaptBooking(res.data);
}

// ---------------------------------------------------------------- Merchant cold rooms

interface MerchantColdRoomsResponse {
  success: boolean;
  count: number;
  data: BackendColdRoom[];
}

export async function getMerchantColdRooms(): Promise<FrontendUnit[]> {
  const res = await get<MerchantColdRoomsResponse>('/merchant/cold-rooms');
  return res.data.map(adaptColdRoom);
}

export interface CreateColdRoomInput {
  name: string;
  address: string;
  description?: string;
  capacityKg: number;
  pricePerKgPerDay: number;  // in naira
}

interface ColdRoomActionResponse {
  success: boolean;
  data: BackendColdRoom;
}

export async function createColdRoom(input: CreateColdRoomInput): Promise<FrontendUnit> {
  const res = await post<ColdRoomActionResponse>('/merchant/cold-rooms', input);
  return adaptColdRoom(res.data);
}

export async function updateColdRoom(id: string, input: Partial<CreateColdRoomInput>): Promise<FrontendUnit> {
  const res = await patch<ColdRoomActionResponse>(`/merchant/cold-rooms/${id}`, input);
  return adaptColdRoom(res.data);
}

export async function setColdRoomStatus(id: string, isActive: boolean): Promise<FrontendUnit> {
  const res = await patch<ColdRoomActionResponse>(`/merchant/cold-rooms/${id}/status`, { isActive });
  return adaptColdRoom(res.data);
}

// ---------------------------------------------------------------- Merchant bookings

export interface MerchantBookingRaw extends BackendBooking {
  customer: {
    farmName?: string;
    user: { fullName: string; email?: string; phone?: string };
  };
}

interface MerchantBookingsResponse {
  success: boolean;
  count: number;
  data: MerchantBookingRaw[];
}

export async function getMerchantBookings(): Promise<{ data: FrontendBooking[]; meta: { page: number; limit: number; total: number } }> {
  const res = await get<MerchantBookingsResponse>('/merchant/bookings');
  const adapted = res.data.map((b) => adaptBooking(b));
  return { data: adapted, meta: { page: 1, limit: adapted.length, total: adapted.length } };
}

interface BookingDecisionResponse {
  success: boolean;
  data: BackendBooking;
}

export async function decideMerchantBooking(bookingId: string, decision: 'APPROVED' | 'REJECTED'): Promise<FrontendBooking> {
  const res = await patch<BookingDecisionResponse>(`/merchant/bookings/${bookingId}/decision`, { status: decision });
  return adaptBooking(res.data);
}

// ---------------------------------------------------------------- Transporter vehicles

export interface BackendVehicle {
  id: string;
  vehicleNumber: string;
  vehicleType: string;
  capacityKg: number;
  isRefrigerated: boolean;
  isAvailable: boolean;
  transporterId: string;
  createdAt: string;
}

interface VehiclesResponse {
  success: boolean;
  count: number;
  data: BackendVehicle[];
}

export async function getTransporterVehicles(): Promise<BackendVehicle[]> {
  const res = await get<VehiclesResponse>('/transporter/vehicles');
  return res.data;
}

export interface RegisterVehicleInput {
  vehicleNumber: string;
  vehicleType: string;
  capacityKg: number;
  isRefrigerated?: boolean;
}

interface VehicleActionResponse {
  success: boolean;
  data: BackendVehicle;
}

export async function registerVehicle(input: RegisterVehicleInput): Promise<BackendVehicle> {
  const res = await post<VehicleActionResponse>('/transporter/vehicles', { ...input, isRefrigerated: input.isRefrigerated ?? true });
  return res.data;
}

export async function setVehicleAvailability(vehicleId: string, isAvailable: boolean): Promise<void> {
  await patch(`/transporter/vehicles/${vehicleId}/availability`, { isAvailable });
}

// ---------------------------------------------------------------- Transport requests (customer)

export interface BackendTransportRequest {
  id: string;
  customerId: string;
  pickupLocation: string;
  deliveryLocation: string;
  quantityKg: number;
  pickupDate: string;
  status: 'PENDING' | 'ACCEPTED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED';
  createdAt: string;
  delivery?: {
    id: string;
    vehicleId: string;
    transporterId: string;
    status?: string;
    pickupTime?: string;
    deliveryTime?: string;
    vehicle?: BackendVehicle;
    transporter?: { businessName?: string };
  };
}

interface TransportRequestsResponse {
  success: boolean;
  count: number;
  data: BackendTransportRequest[];
}

export async function getCustomerTransportRequests(): Promise<BackendTransportRequest[]> {
  const res = await get<TransportRequestsResponse>('/customer/transport-requests');
  return res.data;
}

export interface CreateTransportRequestInput {
  pickupLocation: string;
  deliveryLocation: string;
  quantityKg: number;
  pickupDate: string;  // ISO date string
}

interface TransportRequestActionResponse {
  success: boolean;
  data: BackendTransportRequest;
}

export async function createTransportRequest(input: CreateTransportRequestInput): Promise<BackendTransportRequest> {
  const res = await post<TransportRequestActionResponse>('/customer/transport-requests', input);
  return res.data;
}

// ---------------------------------------------------------------- Transport requests (transporter)

export async function getTransporterRequests(): Promise<BackendTransportRequest[]> {
  const res = await get<TransportRequestsResponse>('/transporter/requests');
  return res.data;
}

interface AcceptRequestResponse {
  success: boolean;
  data: {
    id: string;
    vehicleId: string;
    transportRequestId: string;
    transporterId: string;
    transportRequest: BackendTransportRequest;
    vehicle: BackendVehicle;
  };
}

export async function acceptTransportRequest(requestId: string, vehicleId: string) {
  const res = await post<AcceptRequestResponse>(`/transporter/requests/${requestId}/accept`, { vehicleId });
  return res.data;
}

export async function updateDeliveryStatus(deliveryId: string, status: 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED', notes?: string) {
  await patch(`/transporter/deliveries/${deliveryId}/status`, { status, notes });
}

// ---------------------------------------------------------------- Notifications

export interface BackendNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationsResponse {
  success: boolean;
  data: BackendNotification[];
}

export async function getNotifications(): Promise<BackendNotification[]> {
  const res = await get<NotificationsResponse>('/notifications');
  return res.data;
}

interface UnreadCountResponse {
  success: boolean;
  data: { unreadCount: number };
}

export async function getNotificationUnreadCount(): Promise<number> {
  const res = await get<UnreadCountResponse>('/notifications/unread-count');
  return res.data.unreadCount;
}

export async function markNotificationRead(id: string): Promise<void> {
  await patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await patch('/notifications/read-all');
}

// ---------------------------------------------------------------- Reviews

export interface BackendReview {
  id: string;
  customerId: string;
  coldRoomId: string;
  rating: number;
  comment?: string;
  createdAt: string;
  coldRoom?: { id: string; name: string; address: string };
  customer?: { farmName?: string; user?: { fullName: string } };
}

interface ReviewsForColdRoomResponse {
  success: boolean;
  data: {
    averageRating: number;
    totalReviews: number;
    reviews: BackendReview[];
  };
}

export async function getColdRoomReviews(coldRoomId: string) {
  const res = await get<ReviewsForColdRoomResponse>(`/cold-rooms/${coldRoomId}/reviews`);
  return res.data;
}

export interface SubmitReviewInput {
  coldRoomId: string;
  rating: number;
  comment?: string;
}

interface ReviewActionResponse {
  success: boolean;
  data: BackendReview;
}

export async function submitReview(input: SubmitReviewInput): Promise<BackendReview> {
  const res = await post<ReviewActionResponse>('/customer/reviews', input);
  return res.data;
}

interface CustomerReviewsResponse {
  success: boolean;
  count: number;
  data: BackendReview[];
}

export async function getCustomerReviews(): Promise<BackendReview[]> {
  const res = await get<CustomerReviewsResponse>('/customer/reviews');
  return res.data;
}

// ---------------------------------------------------------------- Admin

export interface AdminDashboardData {
  users: { total: number; byRole: { role: string; _count: { _all: number } }[] };
  approvals: { pendingMerchants: number; pendingTransporters: number };
  coldRooms: { total: number; active: number };
  bookings: { status: string; _count: { _all: number } }[];
  transportRequests: { status: string; _count: { _all: number } }[];
  recentUsers: { id: string; fullName: string; role: string; createdAt: string }[];
}

interface AdminDashboardResponse {
  success: boolean;
  data: AdminDashboardData;
}

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  const res = await get<AdminDashboardResponse>('/admin/dashboard');
  return res.data;
}

export interface AdminUser {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: BackendRole;
  isActive: boolean;
  createdAt: string;
  merchantProfile?: { id: string; businessName: string; businessAddress?: string; isApproved: boolean };
  transporterProfile?: { id: string; businessName?: string; businessAddress?: string; isApproved: boolean };
}

interface AdminUsersResponse {
  success: boolean;
  count: number;
  data: AdminUser[];
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const res = await get<AdminUsersResponse>('/admin/users');
  return res.data;
}

interface AdminActionResponse {
  success: boolean;
  message: string;
  data: unknown;
}

export async function approveMerchant(merchantId: string) {
  return patch<AdminActionResponse>(`/admin/merchants/${merchantId}/approve`);
}

export async function approveTransporter(transporterId: string) {
  return patch<AdminActionResponse>(`/admin/transporters/${transporterId}/approve`);
}

export async function setUserStatus(userId: string, isActive: boolean) {
  return patch<AdminActionResponse>(`/admin/users/${userId}/status`, { isActive });
}

export interface AdminLog {
  id: string;
  adminId: string;
  action: string;
  details: string;
  createdAt: string;
  admin?: { fullName: string; email?: string };
}

interface AdminLogsResponse {
  success: boolean;
  count: number;
  data: AdminLog[];
}

export async function getAdminActivityLogs(): Promise<AdminLog[]> {
  const res = await get<AdminLogsResponse>('/admin/activity-logs');
  return res.data;
}
