import { useState, type FormEventHandler, type ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, EyeIcon, EyeOffIcon, HouseIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { isLoggedOut, meQuery } from '@/lib/session';
import type { MeResponse } from '@/lib/types';
import { cn } from '@/lib/utils';

export const ONBOARDING_STEPS = 4;

/**
 * One onboarding screen (Figma "Owner onboarding"): header with back and
 * step count, heading, content, and the actions pinned to the bottom.
 * With onSubmit the whole screen is one form, so Enter submits it.
 */
export function OnboardingPage({
  step,
  back,
  title,
  intro,
  onSubmit,
  actions,
  children,
}: {
  step?: number;
  back: string;
  title: string;
  intro?: ReactNode;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  actions: ReactNode;
  children?: ReactNode;
}) {
  const body = (
    <>
      <div className="flex flex-col gap-27">
        <div className="flex flex-col gap-6">
          <h1 className="text-26 font-bold">{title}</h1>
          {intro && <div className="text-16 text-muted-foreground">{intro}</div>}
        </div>
        {children}
      </div>
      <div className="mt-auto flex flex-col gap-10 pt-27">{actions}</div>
    </>
  );
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col px-17 pt-10 pb-27">
      <StepHeader step={step} back={back} />
      {onSubmit ? (
        <form noValidate onSubmit={onSubmit} aria-label={title} className="flex flex-1 flex-col pt-27">
          {body}
        </form>
      ) : (
        <main className="flex flex-1 flex-col pt-27">{body}</main>
      )}
    </div>
  );
}

function StepHeader({ step, back }: { step?: number; back: string }) {
  return (
    <header className="flex flex-col gap-10">
      <div className="flex items-center justify-between gap-10">
        <div className="flex items-center gap-10">
          <Button asChild variant="secondary" size="icon" className="rounded-full">
            <Link to={back} aria-label="Back">
              <ArrowLeftIcon aria-hidden="true" />
            </Link>
          </Button>
          {step && (
            <p className="text-13 font-medium text-muted-foreground">
              Step {step} of {ONBOARDING_STEPS}
            </p>
          )}
        </div>
        <Button asChild variant="ghost" size="sm" className="h-44">
          <Link to="/">
            <HouseIcon aria-hidden="true" />
            Home
          </Link>
        </Button>
      </div>
      {step && <Progress value={(step / ONBOARDING_STEPS) * 100} aria-label={`Step ${step} of ${ONBOARDING_STEPS}`} />}
    </header>
  );
}

/** Password field with a show/hide button. */
export function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={shown ? 'text' : 'password'} className={cn('pr-44', props.className)} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 flex w-44 items-center justify-center rounded-r-10 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {shown ? <EyeOffIcon aria-hidden="true" className="size-20" /> : <EyeIcon aria-hidden="true" className="size-20" />}
      </button>
    </div>
  );
}

/**
 * Wraps the owner screens that need a log-in. Sends logged-out people to
 * log in and come back, and gives the screens the current user.
 */
export function OwnerGate() {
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
  if (me.data.user.role !== 'OWNER') {
    const role = me.data.user.role;
    const destination = role === 'ADMIN' ? '/admin' : role === 'TRANSPORTER' ? '/transporter' : '/farmer/search';
    return (
      <main className="mx-auto flex max-w-[560px] flex-col items-start gap-10 p-17">
        <h1 className="text-20 font-semibold">This area is for cold storage owners</h1>
        <p className="text-16 text-muted-foreground">
          You are logged in as {role === 'FARMER' ? 'a farmer' : role === 'TRANSPORTER' ? 'a transporter' : 'an admin'}.
        </p>
        <Button asChild>
          <Link to={destination}>Go to my dashboard</Link>
        </Button>
      </main>
    );
  }
  return <Outlet />;
}

/** The current user, for screens inside OwnerGate. The gate has loaded it already. */
export function useMe(): MeResponse {
  return useQuery(meQuery()).data!;
}
