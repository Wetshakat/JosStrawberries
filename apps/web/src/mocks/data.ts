// Mock and seed data from docs/api-contract.md ("Mock and seed data"):
// 1 admin, 2 owners (one with unitTypes BOTH), 5 farmers, 4 cold rooms in Jos
// and Abuja, 2 reefer vans, 5 produce types and one booking in every status.
// The backend seed script should use the same data, so screens look the same
// before and after the switch to the real API.
//
// All people and businesses here are made up.
import type {
  Booking,
  BookingStatus,
  Location,
  Money,
  OwnerProfile,
  ProduceType,
  Unit,
  User,
} from '../lib/types';
import coldRoomInside from '../assets/photos/cold-room-960.webp';
import coldRoomOutside from '../assets/photos/cold-room-outside-960.webp';
import vehiclePhoto from '../assets/photos/vehicle-960.webp';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ngn = (amount: number): Money => ({ amount, currency: 'NGN' });
const CREATED = '2026-12-01T09:00:00Z';

// ---------------------------------------------------------------- Places

export const places = {
  josNorth: { lat: 9.8965, lng: 8.8583, address: '12 Ahmadu Bello Way', state: 'Plateau', lga: 'Jos North' },
  bukuru: { lat: 9.792, lng: 8.872, address: 'Bukuru Market Road', state: 'Plateau', lga: 'Jos South' },
  farinGada: { lat: 9.9285, lng: 8.8921, address: 'Farin Gada Market, Jos', state: 'Plateau', lga: 'Jos North' },
  wuse: { lat: 9.0765, lng: 7.4686, address: 'Wuse Market, Abuja', state: 'FCT', lga: 'AMAC' },
  garki: { lat: 9.0333, lng: 7.4833, address: 'Area 11, Garki', state: 'FCT', lga: 'AMAC' },
} satisfies Record<string, Location>;

// ---------------------------------------------------------------- People

export const users: User[] = [
  { id: id(1), role: 'ADMIN', fullName: 'Admin User', phone: '+2348000000001', phoneVerified: true, createdAt: CREATED },
  { id: id(2), role: 'OWNER', fullName: 'Amina Yusuf', phone: '+2348012345678', phoneVerified: true, createdAt: CREATED },
  { id: id(3), role: 'OWNER', fullName: 'Chinedu Okafor', phone: '+2348023456789', phoneVerified: true, createdAt: CREATED },
  { id: id(4), role: 'FARMER', fullName: 'Musa Danjuma', phone: '+2348030000001', phoneVerified: true, createdAt: CREATED },
  { id: id(5), role: 'FARMER', fullName: 'Grace Pam', phone: '+2348030000002', phoneVerified: true, createdAt: CREATED },
  { id: id(6), role: 'FARMER', fullName: 'Ibrahim Bello', phone: '+2348030000003', phoneVerified: true, createdAt: CREATED },
  { id: id(7), role: 'FARMER', fullName: 'Ruth Gyang', phone: '+2348030000004', phoneVerified: true, createdAt: CREATED },
  { id: id(8), role: 'FARMER', fullName: 'Sani Lawal', phone: '+2348030000005', phoneVerified: false, createdAt: CREATED },
];

const [admin, amina, chinedu, musa, grace, ibrahim, ruth, sani] = users as [
  User, User, User, User, User, User, User, User,
];
export const seedUsers = { admin, amina, chinedu, musa, grace, ibrahim, ruth, sani };

export const ownerProfiles: OwnerProfile[] = [
  {
    userId: amina.id,
    businessName: 'Plateau Cold Hub',
    unitTypes: 'BOTH',
    location: places.josNorth,
    approvalStatus: 'APPROVED',
    payoutAccount: { bankCode: '058', bankName: 'Guaranty Trust Bank', accountNumberLast4: '6789', accountName: 'PLATEAU COLD HUB' },
  },
  {
    userId: chinedu.id,
    businessName: 'FCT Fresh Storage',
    unitTypes: 'STATIONARY',
    location: places.wuse,
    approvalStatus: 'APPROVED',
  },
];

// Bank codes as used by Nigerian payment providers. Enough for the payout form.
export const banks = [
  { code: '044', name: 'Access Bank' },
  { code: '011', name: 'First Bank of Nigeria' },
  { code: '058', name: 'Guaranty Trust Bank' },
  { code: '50211', name: 'Kuda Bank' },
  { code: '50515', name: 'Moniepoint' },
  { code: '999992', name: 'OPay' },
  { code: '033', name: 'United Bank for Africa' },
  { code: '057', name: 'Zenith Bank' },
];

// ---------------------------------------------------------------- Produce

// Safe ranges are placeholders until the hardware engineers give real ones.
export const produceTypes: ProduceType[] = [
  { id: 'tomato', name: 'Tomato', safeRange: { tempMinC: 10, tempMaxC: 13, humidityMinPct: 85, humidityMaxPct: 95 } },
  { id: 'pepper', name: 'Pepper', safeRange: { tempMinC: 7, tempMaxC: 10, humidityMinPct: 90, humidityMaxPct: 95 } },
  { id: 'leafy-greens', name: 'Leafy greens', safeRange: { tempMinC: 0, tempMaxC: 4, humidityMinPct: 95, humidityMaxPct: 100 } },
  { id: 'onion', name: 'Onion', safeRange: { tempMinC: 0, tempMaxC: 4, humidityMinPct: 65, humidityMaxPct: 70 } },
  { id: 'fruits', name: 'Fruits', safeRange: { tempMinC: 2, tempMaxC: 8, humidityMinPct: 85, humidityMaxPct: 95 } },
];

// ---------------------------------------------------------------- Units

const ownerName = (userId: string) =>
  ownerProfiles.find((p) => p.userId === userId)?.businessName ?? 'Unknown owner';

const coldRoom = (
  n: number,
  owner: User,
  name: string,
  location: Location,
  capacityKg: number,
  koboPerKgPerDay: number,
  status: Unit['status'] = 'ACTIVE',
): Unit => ({
  id: id(100 + n),
  ownerId: owner.id,
  ownerName: ownerName(owner.id),
  type: 'STATIONARY',
  name,
  photos: [],
  status,
  produceTypeIds: ['tomato', 'pepper', 'leafy-greens', 'fruits'],
  capacityKg,
  stationary: { location, pricePerKgPerDay: ngn(koboPerKgPerDay) },
  createdAt: CREATED,
});

const reeferVan = (n: number, name: string, plateNumber: string, capacityKg: number): Unit => ({
  id: id(100 + n),
  ownerId: amina.id,
  ownerName: ownerName(amina.id),
  type: 'MOBILE',
  name,
  description: 'Refrigerated van',
  photos: [],
  status: 'ACTIVE',
  produceTypeIds: ['tomato', 'pepper', 'leafy-greens', 'onion', 'fruits'],
  capacityKg,
  mobile: {
    vehicleType: 'Reefer van',
    plateNumber,
    baseLocation: places.josNorth,
    serviceStates: ['Plateau', 'FCT', 'Kaduna'],
    baseFee: ngn(1_500_000),
    pricePerKm: ngn(50_000),
  },
  createdAt: CREATED,
});

export const units: Unit[] = [
  coldRoom(1, amina, 'Cold Room A', places.josNorth, 5000, 2000),
  coldRoom(2, amina, 'Cold Room B', places.bukuru, 3000, 1800),
  coldRoom(3, chinedu, 'Wuse Cold Store', places.wuse, 8000, 2500),
  coldRoom(4, chinedu, 'Garki Cold Room', places.garki, 4000, 2200, 'PENDING_REVIEW'),
  reeferVan(5, 'Reefer Van 1', 'PL 123 JOS', 3000),
  reeferVan(6, 'Reefer Van 2', 'PL 456 JOS', 1500),
];

const [coldRoomA, coldRoomB, wuseStore, , van1, van2] = units as [Unit, Unit, Unit, Unit, Unit, Unit];

// Placeholder photos (AI generated until real ones exist, DD-017) and the
// 3 simulated devices from the seed rules in docs/api-contract.md.
Object.assign(coldRoomA, { photos: [coldRoomInside, coldRoomOutside], deviceId: id(201) });
Object.assign(coldRoomB, { photos: [coldRoomOutside, coldRoomInside], deviceId: id(202) });
Object.assign(wuseStore, { photos: [coldRoomInside] });
Object.assign(van1, { photos: [vehiclePhoto], deviceId: id(203) });
Object.assign(van2, { photos: [vehiclePhoto] });

// ---------------------------------------------------------------- Pricing

/** Straight-line distance in km, rounded to 0.1. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export const daysBetween = (startDate: string, endDate: string) =>
  Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000);

export const COMMISSION_RATE = 0.1;

/** The full breakdown. Farmer responses must drop commission and ownerPayout. */
export function priceStationary(unit: Unit, quantityKg: number, days: number) {
  const perKgPerDay = unit.stationary!.pricePerKgPerDay.amount;
  const total = quantityKg * days * perKgPerDay;
  const commission = Math.round(total * COMMISSION_RATE);
  return {
    lines: [{ label: `${quantityKg} kg × ${days} days × ₦${perKgPerDay / 100}`, amount: ngn(total) }],
    total: ngn(total),
    commission: ngn(commission),
    ownerPayout: ngn(total - commission),
  };
}

export function priceTrip(unit: Unit, tripKm: number) {
  const { baseFee, pricePerKm } = unit.mobile!;
  const distanceCost = Math.round(tripKm * pricePerKm.amount);
  const total = baseFee.amount + distanceCost;
  const commission = Math.round(total * COMMISSION_RATE);
  return {
    lines: [
      { label: 'Base fee', amount: baseFee },
      { label: `${tripKm} km × ₦${pricePerKm.amount / 100}`, amount: ngn(distanceCost) },
    ],
    total: ngn(total),
    commission: ngn(commission),
    ownerPayout: ngn(total - commission),
  };
}

// ---------------------------------------------------------------- Bookings

const farmerRef = (u: User) => ({ id: u.id, fullName: u.fullName, phone: u.phone! });
const unitRef = (u: Unit) => ({ id: u.id, name: u.name, type: u.type, ownerName: u.ownerName });

const paymentFor = (status: BookingStatus): Booking['payment'] => {
  switch (status) {
    case 'PENDING_PAYMENT':
    case 'EXPIRED':
      return { status: 'UNPAID', method: 'ONLINE' };
    case 'COMPLETED':
      return { status: 'RELEASED', method: 'ONLINE', paidAt: '2026-12-02T10:05:00Z' };
    case 'CANCELLED':
    case 'REJECTED':
      return { status: 'REFUNDED', method: 'ONLINE', paidAt: '2026-12-10T10:05:00Z' };
    default:
      return { status: 'HELD', method: 'ONLINE', paidAt: '2026-12-14T08:05:00Z' };
  }
};

function stationaryBooking(
  n: number,
  code: string,
  status: BookingStatus,
  unit: Unit,
  farmer: User,
  quantityKg: number,
  startDate: string,
  endDate: string,
  extra: Partial<Booking> = {},
): Booking {
  const days = daysBetween(startDate, endDate);
  return {
    id: id(200 + n),
    code,
    type: 'STATIONARY',
    status,
    unit: unitRef(unit),
    farmer: farmerRef(farmer),
    createdBy: 'FARMER',
    produceTypeId: 'tomato',
    quantityKg,
    stationary: { startDate, endDate, days },
    price: priceStationary(unit, quantityKg, days),
    payment: paymentFor(status),
    createdAt: '2026-12-14T08:00:00Z',
    updatedAt: '2026-12-14T08:00:00Z',
    ...extra,
  };
}

function tripBooking(
  n: number,
  code: string,
  status: BookingStatus,
  unit: Unit,
  farmer: User,
  quantityKg: number,
  extra: Partial<Booking> = {},
): Booking {
  const tripKm = distanceKm(places.farinGada, places.wuse);
  return {
    id: id(200 + n),
    code,
    type: 'MOBILE',
    status,
    unit: unitRef(unit),
    farmer: farmerRef(farmer),
    createdBy: 'FARMER',
    produceTypeId: 'leafy-greens',
    quantityKg,
    mobile: { pickup: places.farinGada, dropoff: places.wuse, pickupAt: '2026-12-16T07:00:00Z', distanceKm: tripKm },
    price: priceTrip(unit, tripKm),
    payment: paymentFor(status),
    createdAt: '2026-12-14T08:00:00Z',
    updatedAt: '2026-12-14T08:00:00Z',
    ...extra,
  };
}

export const bookings: Booking[] = [
  stationaryBooking(1, 'SG-7K2P9', 'PENDING_PAYMENT', coldRoomA, musa, 500, '2026-12-16', '2026-12-23', {
    // Relative, so the demo always has a booking that still waits for payment.
    expiresAt: new Date(Date.now() + 12 * 60_000).toISOString(),
  }),
  tripBooking(2, 'SG-3M8QD', 'AWAITING_OWNER', van1, grace, 800, {
    expiresAt: new Date(Date.now() + 25 * 60_000).toISOString(),
  }),
  stationaryBooking(3, 'SG-5T1WX', 'CONFIRMED', coldRoomB, ibrahim, 1200, '2026-12-15', '2026-12-29'),
  tripBooking(4, 'SG-9H4LC', 'IN_PROGRESS', van1, musa, 1000, {
    mobile: {
      pickup: places.farinGada,
      dropoff: places.wuse,
      pickupAt: '2026-12-14T06:00:00Z',
      distanceKm: distanceKm(places.farinGada, places.wuse),
      stage: 'IN_TRANSIT',
      stageUpdatedAt: '2026-12-14T07:10:00Z',
    },
  }),
  stationaryBooking(5, 'SG-2B6RN', 'COMPLETED', wuseStore, ruth, 2000, '2026-12-01', '2026-12-08', {
    stationary: {
      startDate: '2026-12-01',
      endDate: '2026-12-08',
      days: 7,
      checkedInAt: '2026-12-01T09:30:00Z',
      checkedOutAt: '2026-12-08T15:00:00Z',
    },
  }),
  stationaryBooking(6, 'SG-8Z5KV', 'CANCELLED', coldRoomA, sani, 300, '2026-12-18', '2026-12-20', {
    cancelReason: 'Harvest delayed',
  }),
  tripBooking(7, 'SG-4F7JY', 'REJECTED', van2, ibrahim, 1400, { cancelReason: 'Van booked for maintenance' }),
  stationaryBooking(8, 'SG-6P3GA', 'EXPIRED', wuseStore, grace, 600, '2026-12-12', '2026-12-15'),
  // Gives Amina (Plateau Cold Hub) a finished booking, so her earnings are not empty.
  stationaryBooking(9, 'SG-1A8MD', 'COMPLETED', coldRoomA, ruth, 800, '2026-12-02', '2026-12-09', {
    stationary: {
      startDate: '2026-12-02',
      endDate: '2026-12-09',
      days: 7,
      checkedInAt: '2026-12-02T08:40:00Z',
      checkedOutAt: '2026-12-09T16:20:00Z',
    },
    updatedAt: '2026-12-09T16:20:00Z',
  }),
];

// ---------------------------------------------------------------- Payments

/**
 * Simulated checkout (docs/api-contract.md, Payments): reference → payment.
 * The demo checkout page sets the outcome, as the provider would.
 */
export const payments = new Map<string, { bookingId: string; callbackUrl: string; outcome: 'PENDING' | 'PAID' | 'FAILED' }>();
