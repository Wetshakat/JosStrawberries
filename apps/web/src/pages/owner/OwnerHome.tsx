import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronRightIcon, CircleCheckIcon } from 'lucide-react';
import { RevealList } from '@/components/motion';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDay, formatKg, todayInLagos } from '@/lib/format';
import { ownerPaths } from '@/lib/session';
import { unitStatusLook } from '@/lib/status';
import type { Booking } from '@/lib/types';
import { produceTypesQuery } from '../farmer/coldRoomSearch';
import { formatTime } from '../farmer/bookingShared';
import { initials } from '@/components/account';
import { useMe } from './onboarding/OnboardingPage';
import { OwnerPage } from './OwnerLayout';
import { bookingLoad, ownerBookingsQuery, ownerUnitsQuery } from './ownerShared';

const longDay = new Intl.DateTimeFormat('en-NG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' });

/** What needs the owner today, most urgent first. */
function needsYou(list: Booking[], today: string) {
  const items: { booking: Booking; title: string; when: string }[] = [];
  for (const b of list) {
    if (b.status === 'AWAITING_OWNER') {
      items.push({
        booking: b,
        title: `Trip request from ${b.farmer.fullName}`,
        when: b.expiresAt ? `Answer by ${formatTime(b.expiresAt)}` : 'Accept or decline',
      });
    } else if (b.status === 'CONFIRMED' && b.stationary && b.stationary.startDate <= today) {
      items.push({ booking: b, title: `${b.farmer.fullName} is bringing produce`, when: `From ${formatDay(b.stationary.startDate)}` });
    } else if (b.status === 'IN_PROGRESS' && b.stationary && b.stationary.endDate <= today) {
      items.push({ booking: b, title: `${b.farmer.fullName} collects produce`, when: `Due ${formatDay(b.stationary.endDate)}` });
    } else if (b.status === 'CONFIRMED' && b.mobile && b.mobile.pickupAt.slice(0, 10) <= today) {
      items.push({ booking: b, title: `Pick up for ${b.farmer.fullName}`, when: `Pickup ${formatTime(b.mobile.pickupAt)}` });
    }
  }
  const rank = (b: Booking) => (b.status === 'AWAITING_OWNER' ? 0 : 1);
  return items.sort((a, b) => rank(a.booking) - rank(b.booking));
}

// Owner home (PRD O4, O5, O6, O10): what needs you today, money and units.
export function OwnerHome() {
  const me = useMe();
  const bookings = useQuery(ownerBookingsQuery());
  const units = useQuery(ownerUnitsQuery());
  const produceTypes = useQuery(produceTypesQuery());
  const produceName = (id: string) => produceTypes.data?.data.find((p) => p.id === id)?.name;

  const today = todayInLagos();
  const todo = bookings.data ? needsYou(bookings.data.data, today) : [];

  return (
    <OwnerPage>
      <div className="flex items-start justify-between gap-17">
        <div className="flex min-w-0 flex-col gap-4">
          <p className="text-13 text-muted-foreground">{longDay.format(new Date())}</p>
          <h1 className="text-26 font-bold">{me.ownerProfile?.businessName ?? 'Your business'}</h1>
        </div>
        <Link
          to={ownerPaths.account}
          aria-label="Account"
          className="flex size-44 shrink-0 items-center justify-center rounded-full bg-primary-soft text-13 font-semibold text-primary-strong outline-none hover:bg-brand-200 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span aria-hidden="true">{initials(me.user.fullName)}</span>
        </Link>
      </div>

      <Link
        to={ownerPaths.earnings}
        className="grid grid-cols-2 gap-10 rounded-17 bg-surface p-17 press-card outline-none hover:bg-surface-high focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex flex-col gap-2">
          <span className="text-13 text-muted-foreground">Held for you</span>
          <span className="text-16 font-semibold">Not available yet</span>
        </span>
        <span className="flex flex-col gap-2">
          <span className="text-13 text-muted-foreground">Paid this month</span>
          <span className="text-16 font-semibold">Not available yet</span>
        </span>
        <span className="col-span-2 text-13 font-semibold text-primary-strong">See earnings</span>
      </Link>

      <section aria-labelledby="needs-you" className="flex flex-col gap-10">
        <h2 id="needs-you" className="text-20 font-semibold">
          Needs you
        </h2>
        {bookings.isPending ? (
          <Skeleton className="h-72 w-full rounded-17" />
        ) : bookings.isError ? (
          <div role="alert" className="flex flex-col items-start gap-10">
            <p className="text-16">We could not load your bookings. Check your internet connection and try again.</p>
            <Button variant="secondary" onClick={() => bookings.refetch()}>
              Try again
            </Button>
          </div>
        ) : todo.length === 0 ? (
          <div className="flex items-center gap-10 rounded-17 bg-surface p-17">
            <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            <p className="text-16">Nothing needs you right now. New trip requests and today's arrivals show here.</p>
          </div>
        ) : (
          <RevealList className="flex flex-col gap-10">
            {todo.map(({ booking: b, title, when }) => (
              <li key={b.id}>
                <Link
                  to={ownerPaths.booking(b.id)}
                  className="flex items-center gap-10 rounded-17 bg-surface p-17 press-card outline-none hover:bg-surface-high focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="text-16 font-semibold">{title}</span>
                    <span className="text-13 text-muted-foreground">
                      {b.unit.name} · {bookingLoad(b, produceName(b.produceTypeId))}
                    </span>
                    <span
                      className={
                        b.status === 'AWAITING_OWNER' ? 'text-13 font-semibold text-warning-strong' : 'text-13'
                      }
                    >
                      {when}
                    </span>
                  </span>
                  <ChevronRightIcon aria-hidden="true" className="size-20 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </RevealList>
        )}
        <Link
          to={ownerPaths.bookings}
          className="inline-flex min-h-44 items-center self-start font-semibold text-primary-strong underline underline-offset-4"
        >
          See all bookings
        </Link>
      </section>

      <section aria-labelledby="your-units" className="flex flex-col gap-10">
        <div className="flex items-center justify-between gap-10">
          <h2 id="your-units" className="text-20 font-semibold">
            Your units
          </h2>
          <Link
            to={ownerPaths.units}
            className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4"
          >
            See all
          </Link>
        </div>
        {units.isPending ? (
          <Skeleton className="h-116 w-full rounded-17" />
        ) : units.data ? (
          <RevealList className="flex flex-col divide-y divide-border rounded-17 bg-surface px-17">
            {units.data.data.slice(0, 4).map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-10 py-10">
                <span className="flex min-w-0 flex-col">
                  <span className="text-16 font-medium">{u.name}</span>
                  <span className="text-13 text-muted-foreground">
                    {u.type === 'STATIONARY' ? 'Cold room' : 'Vehicle'} · {formatKg(u.capacityKg)}
                  </span>
                </span>
                <StatusBadge look={unitStatusLook(u.status)} className="shrink-0" />
              </li>
            ))}
          </RevealList>
        ) : null}
      </section>
    </OwnerPage>
  );
}
