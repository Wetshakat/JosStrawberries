import { useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRightIcon, MenuIcon } from 'lucide-react';
import { LogOutDialog } from '@/components/account';
import { Wordmark } from '@/components/Wordmark';
import { Button } from '@/components/ui/button';
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { getRefreshToken } from '@/lib/auth';
import { homeFor, meQuery, ownerPaths } from '@/lib/session';
import type { MeResponse } from '@/lib/types';

const HOW_IT_WORKS = 'how-it-works';

const paths = {
  logIn: '/login',
  signUp: '/register',
  farmerBookings: '/farmer/bookings',
  farmerAccount: '/farmer/account',
};

function homeLink(me: MeResponse) {
  switch (me.user.role) {
    case 'FARMER':
      return { label: 'Your bookings', to: paths.farmerBookings, account: paths.farmerAccount };
    case 'OWNER':
      return { label: 'Your business', to: homeFor(me), account: ownerPaths.account };
    case 'TRANSPORTER':
      return { label: 'Your transport jobs', to: '/transporter', account: null };
    default:
      return { label: 'Admin', to: '/admin', account: null };
  }
}

export function LandingHeader() {
  const me = useQuery({ ...meQuery(), enabled: !!getRefreshToken() });
  const home = me.data ? homeLink(me.data) : null;

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/95 shadow-sm backdrop-blur-xl">
      <div className="mx-auto flex h-76 w-full max-w-[1280px] items-center gap-20 px-17 lg:px-44">
        <Link
          to="/"
          aria-label="Jos Strawberries and Grains, home"
          className="inline-flex min-h-44 shrink-0 items-center"
        >
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-6 lg:flex">
          <a
            href={`#${HOW_IT_WORKS}`}
            className="rounded-full px-17 py-11 text-13 font-semibold text-muted-foreground transition-colors hover:bg-surface hover:text-primary-strong"
          >
            How it works
          </a>
          <Link
            to={paths.signUp}
            className="rounded-full px-17 py-11 text-13 font-semibold text-muted-foreground transition-colors hover:bg-surface hover:text-primary-strong"
          >
            For service providers
          </Link>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-8">
          {home ? (
            <Button asChild size="sm" className="h-44 rounded-full px-18 lg:h-42">
              <Link to={home.to}>
                {home.label}
                <ArrowRightIcon className="ml-7 size-15" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden h-42 rounded-full px-17 lg:inline-flex">
                <Link to={paths.logIn}>Log in</Link>
              </Button>
              <Button asChild size="sm" className="hidden h-42 rounded-full px-20 shadow-sm lg:inline-flex">
                <Link to={paths.signUp}>
                  Get started
                  <ArrowRightIcon className="ml-7 size-15" aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
          <PhoneMenu me={me.data} />
        </div>
      </div>
    </header>
  );
}

function PhoneMenu({ me }: { me?: MeResponse }) {
  const [open, setOpen] = useState(false);
  const scrollAfterClose = useRef(false);
  const home = me ? homeLink(me) : null;

  function goToHowItWorks(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    scrollAfterClose.current = true;
    setOpen(false);
  }

  const linkClass =
    'flex min-h-60 items-center text-18 font-semibold transition-colors hover:text-primary-strong';

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Open menu"
          className="size-42 rounded-full lg:hidden"
        >
          <MenuIcon className="size-19" />
        </Button>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="lg:hidden"
        onCloseAutoFocus={(event) => {
          if (!scrollAfterClose.current) return;
          scrollAfterClose.current = false;
          event.preventDefault();
          history.replaceState(null, '', `#${HOW_IT_WORKS}`);
          document.getElementById(HOW_IT_WORKS)?.scrollIntoView();
        }}
      >
        <SheetHeader className="h-72 justify-center pt-0">
          <SheetTitle>Explore Jos Strawberries</SheetTitle>
        </SheetHeader>

        <SheetBody>
          <nav aria-label="Menu">
            <ul className="flex flex-col divide-y divide-border">
              <li>
                <a href={`#${HOW_IT_WORKS}`} onClick={goToHowItWorks} className={linkClass}>
                  How it works
                </a>
              </li>
              {home?.account && (
                <li>
                  <Link to={home.account} onClick={() => setOpen(false)} className={linkClass}>
                    Account
                  </Link>
                </li>
              )}
              {!home && (
                <li>
                  <Link to={paths.signUp} onClick={() => setOpen(false)} className={linkClass}>
                    Create an account
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        </SheetBody>

        <SheetFooter className="pb-[max(17px,env(safe-area-inset-bottom))]">
          {home ? (
            <>
              <Button asChild size="lg">
                <Link to={home.to} onClick={() => setOpen(false)}>
                  {home.label}
                </Link>
              </Button>
              <LogOutDialog onDone={() => setOpen(false)}>
                <Button variant="ghost" size="lg" className="text-danger-strong hover:text-danger-strong">
                  Log out
                </Button>
              </LogOutDialog>
            </>
          ) : (
            <>
              <Button asChild size="lg">
                <Link to={paths.signUp} onClick={() => setOpen(false)}>
                  Get started
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={paths.logIn} onClick={() => setOpen(false)}>
                  Log in
                </Link>
              </Button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
