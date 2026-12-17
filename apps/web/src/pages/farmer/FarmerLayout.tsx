import type { ReactNode } from 'react';
import { Link, Outlet } from 'react-router';
import { ClipboardListIcon, HouseIcon, SearchIcon, UserRoundIcon } from 'lucide-react';
import { FloatingTabBar } from '@/components/FloatingTabBar';
import { cn } from '@/lib/utils';

/** The farmer area. Screens are phone-first and stay narrow on wide screens. */
export function FarmerLayout() {
  return (
    <div className="min-h-dvh bg-background">
      <Outlet />
    </div>
  );
}

/** Page column for farmer screens. withTabBar leaves room for the floating bar. */
export function FarmerPage({
  withTabBar = false,
  className,
  children,
}: {
  withTabBar?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <main className={cn('mx-auto flex w-full max-w-[560px] flex-col gap-27 px-17 pt-27', withTabBar ? 'pb-116' : 'pb-44', className)}>
      <div className="flex justify-end">
        <Link
          to="/"
          className="inline-flex min-h-44 items-center gap-8 rounded-10 px-12 text-14 font-semibold text-primary-strong hover:bg-surface"
        >
          <HouseIcon size={18} aria-hidden="true" />
          Home
        </Link>
      </div>
      {children}
      {withTabBar && <FarmerTabBar />}
    </main>
  );
}

export function FarmerTabBar() {
  return (
    <FloatingTabBar
      items={[
        { to: '/farmer/search', label: 'Search', icon: SearchIcon },
        { to: '/farmer/bookings', label: 'Bookings', icon: ClipboardListIcon },
        { to: '/farmer/account', label: 'Account', icon: UserRoundIcon },
      ]}
    />
  );
}
