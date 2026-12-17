import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useNavigate } from 'react-router';
import { ClipboardListIcon, HouseIcon, TicketCheckIcon, WalletIcon, WarehouseIcon } from 'lucide-react';
import { FloatingTabBar } from '@/components/FloatingTabBar';
import { ownerNextPath, ownerPaths } from '@/lib/session';
import { cn } from '@/lib/utils';
import { useMe } from './onboarding/OnboardingPage';

/**
 * The owner area after onboarding. Owners who have not finished onboarding go
 * back to their next step. Phone first: owners work at the counter or on the road.
 */
export function OwnerLayout() {
  const me = useMe();
  const navigate = useNavigate();
  const next = ownerNextPath(me);
  if (next !== ownerPaths.home) return <Navigate to={next} replace />;
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex w-full max-w-[560px] justify-end px-17 pt-10">
        <Link
          to="/"
          className="inline-flex min-h-44 items-center gap-8 rounded-10 px-12 text-14 font-semibold text-primary-strong hover:bg-surface"
        >
          <HouseIcon size={18} aria-hidden="true" />
          Home
        </Link>
      </header>
      <Outlet />
      <FloatingTabBar
        items={[
          { to: ownerPaths.home, label: 'Dashboard', icon: HouseIcon, end: true },
          { to: ownerPaths.bookings, label: 'Bookings', icon: ClipboardListIcon },
          { to: ownerPaths.units, label: 'Units', icon: WarehouseIcon },
          { to: ownerPaths.earnings, label: 'Earnings', icon: WalletIcon },
        ]}
        action={{ label: 'Check in with a booking code', icon: TicketCheckIcon, onClick: () => navigate(ownerPaths.checkIn) }}
      />
    </div>
  );
}

/** Page column for owner screens. Leaves room for the floating tab bar. */
export function OwnerPage({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <main className={cn('mx-auto flex w-full max-w-[560px] flex-col gap-27 px-17 pt-27 pb-116', className)}>
      {children}
    </main>
  );
}
