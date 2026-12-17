import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  ClipboardListIcon,
  HistoryIcon,
  SearchIcon,
} from 'lucide-react';
import { RevealList } from '@/components/motion';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDay, formatDayRange, formatKg, formatMoney } from '@/lib/format';
import { bookingStatusLook } from '@/lib/status';
import type { Booking } from '@/lib/types';
import { FarmerPage } from './FarmerLayout';
import { paths, produceTypesQuery } from './coldRoomSearch';
import { bookingsQuery, formatTime, UPCOMING } from './bookingShared';

export function BookingsPage() {
  const [params, setParams] = useSearchParams();
  const show = params.get('show') === 'past' ? 'past' : 'upcoming';
  const list = useQuery(bookingsQuery());
  const produceTypes = useQuery(produceTypesQuery());

  const produceName = (id: string) =>
    produceTypes.data?.data.find((p) => p.id === id)?.name.toLowerCase() ?? '';

  const all = list.data?.data ?? [];
  const groups = {
    upcoming: all.filter((b) => UPCOMING.includes(b.status)),
    past: all.filter((b) => !UPCOMING.includes(b.status)),
  };

  return (
    <FarmerPage
      withTabBar
      className="max-w-[920px] gap-32 pt-32 sm:pt-44 lg:gap-40 lg:pt-56"
    >
      <section className="flex flex-col gap-12 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-7">
          <p className="text-12 font-semibold uppercase tracking-[0.12em] text-primary-strong">
            FARMER DASHBOARD
          </p>
          <h1 className="text-30 font-bold tracking-tight sm:text-36">My bookings</h1>
          <p className="max-w-[520px] text-15 leading-relaxed text-muted-foreground">
            Keep track of your storage and refrigerated transport requests in one place.
          </p>
        </div>

        <Button asChild className="h-46 shrink-0 rounded-full px-20">
          <Link to={paths.search}>
            <SearchIcon className="mr-8 size-16" aria-hidden="true" />
            Find cold storage
          </Link>
        </Button>
      </section>

      <section aria-label="Booking overview" className="grid grid-cols-2 gap-12">
        <div className="flex min-h-[116px] flex-col justify-between rounded-18 bg-surface p-17 sm:p-22">
          <div className="flex items-center justify-between gap-8">
            <span className="text-13 font-medium text-muted-foreground">Upcoming</span>
            <CalendarDaysIcon className="size-19 text-primary-strong" aria-hidden="true" />
          </div>
          {list.isPending ? (
            <Skeleton className="h-30 w-16" />
          ) : (
            <p className="text-30 font-bold tabular-nums">{list.isError ? '—' : groups.upcoming.length}</p>
          )}
          <p className="text-12 text-muted-foreground">Bookings in progress or awaiting action</p>
        </div>

        <div className="flex min-h-[116px] flex-col justify-between rounded-18 bg-surface p-17 sm:p-22">
          <div className="flex items-center justify-between gap-8">
            <span className="text-13 font-medium text-muted-foreground">Past bookings</span>
            <HistoryIcon className="size-19 text-muted-foreground" aria-hidden="true" />
          </div>
          {list.isPending ? (
            <Skeleton className="h-30 w-16" />
          ) : (
            <p className="text-30 font-bold tabular-nums">{list.isError ? '—' : groups.past.length}</p>
          )}
          <p className="text-12 text-muted-foreground">Completed or cancelled bookings</p>
        </div>
      </section>

      <section className="flex flex-col gap-17">
        <div className="flex flex-col gap-5">
          <h2 className="text-20 font-bold">Your activity</h2>
          <p className="text-14 text-muted-foreground">
            View the status and details of your bookings.
          </p>
        </div>

        <Tabs
          value={show}
          onValueChange={(v) =>
            setParams(v === 'past' ? { show: 'past' } : {}, { replace: true })
          }
        >
          <TabsList className="h-48 w-full justify-start rounded-full bg-surface p-5 sm:w-fit">
            <TabsTrigger value="upcoming" className="rounded-full px-20">
              Upcoming ({list.isError ? '—' : groups.upcoming.length})
            </TabsTrigger>
            <TabsTrigger value="past" className="rounded-full px-20">
              Past ({list.isError ? '—' : groups.past.length})
            </TabsTrigger>
          </TabsList>

          {(['upcoming', 'past'] as const).map((tab) => (
            <TabsContent key={tab} value={tab} className="pt-20">
              {list.isPending ? (
                <div aria-busy="true" aria-label="Loading bookings" className="grid gap-12 sm:grid-cols-2">
                  <Skeleton className="h-150 w-full rounded-18" />
                  <Skeleton className="h-150 w-full rounded-18" />
                </div>
              ) : list.isError ? (
                <div role="alert" className="flex flex-col items-start gap-12 rounded-18 bg-surface p-24">
                  <p className="text-17 font-semibold">We could not load your bookings</p>
                  <p className="text-14 text-muted-foreground">
                    Check your internet connection and try again.
                  </p>
                  <Button variant="secondary" onClick={() => list.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : groups[tab].length === 0 ? (
                <Empty tab={tab} />
              ) : (
                <RevealList className="grid gap-12 sm:grid-cols-2">
                  {groups[tab].map((b) => (
                    <li key={b.id}>
                      <BookingCard booking={b} produce={produceName(b.produceTypeId)} />
                    </li>
                  ))}
                </RevealList>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </FarmerPage>
  );
}

const town = (address: string) => address.split(',')[0];

function BookingCard({ booking: b, produce }: { booking: Booking; produce: string }) {
  const when = b.stationary
    ? formatDayRange(b.stationary.startDate, b.stationary.endDate)
    : b.mobile
      ? `${town(b.mobile.pickup.address)} to ${town(b.mobile.dropoff.address)} · ${formatDay(b.mobile.pickupAt.slice(0, 10))}`
      : '';

  return (
    <Link
      to={paths.booking(b.id)}
      className="group flex min-h-[164px] flex-col justify-between gap-16 rounded-18 bg-surface p-20 transition-colors hover:bg-surface-high focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:p-22"
    >
      <div className="flex items-start justify-between gap-10">
        <div className="flex min-w-0 flex-col gap-5">
          <p className="truncate text-16 font-semibold">{b.unit.name}</p>
          <p className="text-12 text-muted-foreground">{b.code}</p>
        </div>
        <StatusBadge look={bookingStatusLook(b.status, b.type)} className="shrink-0" />
      </div>

      <div className="flex flex-col gap-6">
        <p className="text-13 text-muted-foreground">{when}</p>
        <p className="text-13 text-muted-foreground">
          {formatKg(b.quantityKg)} {produce}
        </p>
      </div>

      <div className="flex items-center justify-between gap-10 border-t border-border/60 pt-12">
        <p className="text-17 font-bold">{formatMoney(b.price.total)}</p>
        <span className="inline-flex items-center gap-5 text-13 font-semibold text-primary-strong">
          View details
          <ArrowRightIcon className="size-15 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </div>

      {b.status === 'PENDING_PAYMENT' && b.expiresAt && (
        <p className="text-13 font-semibold text-warning-strong">
          Pay by {formatTime(b.expiresAt)} to keep your space
        </p>
      )}
    </Link>
  );
}

function Empty({ tab }: { tab: 'upcoming' | 'past' }) {
  const upcoming = tab === 'upcoming';

  return (
    <div className="flex flex-col items-center rounded-20 bg-surface px-20 py-48 text-center sm:px-40 sm:py-64">
      <span className="mb-20 flex size-76 items-center justify-center rounded-24 bg-primary/10 text-primary-strong">
        {upcoming ? (
          <CalendarDaysIcon className="size-32" aria-hidden="true" />
        ) : (
          <ClipboardListIcon className="size-32" aria-hidden="true" />
        )}
      </span>

      <p className="text-21 font-bold">
        {upcoming ? 'Your next harvest journey starts here' : 'No past bookings yet'}
      </p>

      <p className="mt-9 max-w-[390px] text-14 leading-relaxed text-muted-foreground">
        {upcoming
          ? 'You have no upcoming bookings. Find suitable cold storage for your harvest and keep everything organised here.'
          : 'Once you complete or cancel a booking, it will appear here so you can easily review your history.'}
      </p>

      {upcoming && (
        <Button asChild className="mt-22 h-46 rounded-full px-22">
          <Link to={paths.search}>
            Explore cold storage
            <ArrowRightIcon className="ml-8 size-16" aria-hidden="true" />
          </Link>
        </Button>
      )}
    </div>
  );
}
