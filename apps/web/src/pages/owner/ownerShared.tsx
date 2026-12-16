import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api';
import { formatDay, formatDayRange, formatKg } from '@/lib/format';
import type { Booking } from '@/lib/types';

export function ownerBookingsQuery() {
  return queryOptions({
    queryKey: ['owner', 'bookings'],
    queryFn: () => unwrap(api.GET('/owner/bookings', { params: { query: { limit: 100 } } })),
  });
}

export function ownerBookingQuery(id: string) {
  return queryOptions({
    queryKey: ['owner', 'booking', id],
    queryFn: () => unwrap(api.GET('/owner/bookings/{id}', { params: { path: { id } } })),
  });
}

export function ownerUnitsQuery() {
  return queryOptions({
    queryKey: ['owner', 'units'],
    queryFn: () => unwrap(api.GET('/owner/units', { params: { query: { limit: 100 } } })),
  });
}



/** Booking groups on the owner's Bookings tab. */
export const OWNER_GROUPS = {
  requests: ['AWAITING_OWNER'],
  active: ['PENDING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'],
  past: ['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'],
} satisfies Record<string, Booking['status'][]>;

export type OwnerGroup = keyof typeof OWNER_GROUPS;

const town = (address: string) => address.split(',')[0];

/** "16–23 Dec" for a cold room, "Farin Gada Market to Wuse Market · 16 Dec" for a trip. */
export function bookingWhen(b: Booking) {
  if (b.stationary) return formatDayRange(b.stationary.startDate, b.stationary.endDate);
  if (b.mobile) {
    return `${town(b.mobile.pickup.address)} to ${town(b.mobile.dropoff.address)} · ${formatDay(b.mobile.pickupAt.slice(0, 10))}`;
  }
  return '';
}

/** "1,200 kg tomato" */
export const bookingLoad = (b: Booking, produceName?: string) =>
  `${formatKg(b.quantityKg)}${produceName ? ` ${produceName.toLowerCase()}` : ''}`;

/** What the owner gets from a booking: the price minus the commission. */
export const ownerPayout = (b: Booking) => b.price.ownerPayout ?? b.price.total;
