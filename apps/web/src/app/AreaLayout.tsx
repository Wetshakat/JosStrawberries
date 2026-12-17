import { Link, Outlet } from 'react-router';
import { HouseIcon } from 'lucide-react';
import { LogOutDialog } from '@/components/account';
import { Button } from '@/components/ui/button';

// Placeholder shell for the admin area. Replace it with the real design.
export function AreaLayout({ area }: { area: string }) {
  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between gap-17 border-b border-border px-17 py-10">
        <Link to="/" className="font-semibold">
          Jos Strawberries and Grains
        </Link>
        <div className="flex items-center gap-10">
          <span className="text-13 text-muted-foreground">{area}</span>
          <Button asChild variant="outline" size="sm" className="h-44">
            <Link to="/">
              <HouseIcon aria-hidden="true" />
              Home
            </Link>
          </Button>
          <LogOutDialog>
            <Button variant="ghost" size="sm" className="h-44">
              Log out
            </Button>
          </LogOutDialog>
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-17">
        <Outlet />
      </main>
    </div>
  );
}
