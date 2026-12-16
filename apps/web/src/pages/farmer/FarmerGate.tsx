import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { homeFor, isLoggedOut, meQuery } from '@/lib/session';
import type { MeResponse } from '@/lib/types';

/**
 * Booking screens need a farmer who is logged in. Search and unit details stay
 * open to everyone. Logged-out farmers go to log-in and come back here after.
 */
export function FarmerGate() {
  const me = useQuery(meQuery());
  const location = useLocation();
  if (me.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading" className="mx-auto flex max-w-[560px] flex-col gap-17 p-17">
        <Skeleton className="h-44 w-1/3 rounded-full" />
        <Skeleton className="h-32 w-2/3 rounded-6" />
        <Skeleton className="h-116 w-full rounded-17" />
      </div>
    );
  }
  if (me.isError) {
    if (isLoggedOut(me.error)) {
      return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
    }
    return (
      <main role="alert" className="mx-auto flex max-w-[560px] flex-col items-start gap-10 p-17">
        <h1 className="text-20 font-semibold">We could not load your account</h1>
        <p className="text-16 text-muted-foreground">Check your internet connection and try again.</p>
        <Button onClick={() => me.refetch()}>Try again</Button>
      </main>
    );
  }
  if (me.data.user.role !== 'FARMER') {
    const roleWord = me.data.user.role === 'OWNER'
      ? 'a cold storage owner'
      : me.data.user.role === 'TRANSPORTER'
        ? 'a transporter'
        : 'an admin';
    return (
      <main className="mx-auto flex max-w-[560px] flex-col items-start gap-10 p-17">
        <h1 className="text-20 font-semibold">Bookings are for farmer accounts</h1>
        <p className="text-16 text-muted-foreground">
          You are logged in as {roleWord}.
        </p>
        <Button asChild>
          <Link to={homeFor(me.data)}>Go to my dashboard</Link>
        </Button>
      </main>
    );
  }
  return <Outlet />;
}

/** The current farmer, for screens inside FarmerGate. The gate has loaded it already. */
export function useFarmer(): MeResponse {
  return useQuery(meQuery()).data!;
}
