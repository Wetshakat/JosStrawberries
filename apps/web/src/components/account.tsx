import { useState, type ComponentType, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronRightIcon, LogOutIcon } from 'lucide-react';
import { toast } from 'sonner';
import { RevealList } from './motion';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { clearTokens, getRefreshToken } from '@/lib/auth';
import { clearPersistedMe } from '@/lib/backend';
import { formatPhone } from '@/lib/phone';
import type { User } from '@/lib/types';
import { cn } from '@/lib/utils';

type Icon = ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;

/** "Musa Danjuma" → "MD". */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

const roleWord: Record<string, string> = {
  FARMER: 'Farmer',
  OWNER: 'Cold storage owner',
  TRANSPORTER: 'Transporter',
  ADMIN: 'Admin',
};

/** Top of the account page: initials, name, phone and role. */
export function AccountHeader({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-17">
      <span
        aria-hidden="true"
        className="flex size-60 shrink-0 items-center justify-center rounded-full bg-primary-soft text-20 font-semibold text-primary-strong"
      >
        {initials(user.fullName)}
      </span>
      <div className="flex min-w-0 flex-col gap-2">
        <p className="truncate text-20 font-semibold">{user.fullName}</p>
        <p className="text-13 text-muted-foreground">
          {user.phone ? formatPhone(user.phone) : user.email ?? '—'} · {roleWord[user.role] ?? user.role}
        </p>
      </div>
    </div>
  );
}

/** A titled group of rows on one surface. */
export function AccountGroup({ title, label, children }: { title?: string; label?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-10" aria-label={title ? undefined : label}>
      {title && <h2 className="text-16 font-semibold">{title}</h2>}
      <RevealList className="flex flex-col divide-y divide-border overflow-hidden rounded-17 bg-surface">{children}</RevealList>
    </section>
  );
}

/**
 * One row in an account group. It opens something when it has to, href or
 * onClick, and shows a chevron when it leads to another page or sheet.
 */
export function AccountRow({
  icon: Icon,
  label,
  value,
  danger = false,
  to,
  href,
  onClick,
}: {
  icon: Icon;
  label: string;
  value?: string;
  danger?: boolean;
  /** A page in the app. */
  to?: string;
  /** A link outside the app, such as tel:. */
  href?: string;
  /** Opens a sheet or dialog. */
  onClick?: () => void;
}) {
  const content = (
    <>
      <Icon aria-hidden="true" className={cn('size-20 shrink-0', danger ? 'text-danger-strong' : 'text-muted-foreground')} />
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className={cn('text-16', danger ? 'font-semibold text-danger-strong' : 'font-medium')}>{label}</span>
        {value && <span className="text-13 break-words text-muted-foreground">{value}</span>}
      </span>
      {!danger && (to || href || onClick) && (
        <ChevronRightIcon aria-hidden="true" className="size-20 shrink-0 text-muted-foreground" />
      )}
    </>
  );
  const rowClass =
    'flex min-h-60 w-full items-center gap-17 px-17 py-10 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset';
  const pressable = 'hover:bg-surface-high active:bg-surface-high';

  if (to) {
    return (
      <li>
        <Link to={to} className={cn(rowClass, pressable)}>
          {content}
        </Link>
      </li>
    );
  }
  if (href) {
    return (
      <li>
        <a href={href} className={cn(rowClass, pressable)}>
          {content}
        </a>
      </li>
    );
  }
  if (onClick) {
    return (
      <li>
        <button type="button" onClick={onClick} className={cn(rowClass, pressable)}>
          {content}
        </button>
      </li>
    );
  }
  return <li className={rowClass}>{content}</li>;
}

// ---------------------------------------------------------------- Log out

/**
 * Ends the session. The server call is best effort: when the network is down,
 * the phone still forgets the tokens, so nobody else can use the account.
 */
export function useLogOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) return;
      try {
        await api.POST('/auth/logout', { body: { refreshToken } });
      } catch {
        // Offline or slow. Log out on this phone anyway.
      }
    },
    onSettled: async () => {
      clearTokens();
      clearPersistedMe();
      await navigate('/', { replace: true });
      queryClient.clear();
      toast.success("You're logged out");
    },
  });
}

/**
 * Wraps a trigger (a row or a button) that asks "Log out?" first (DD-027).
 * onDone runs after log-out, for example to close the menu the trigger sits in.
 */
export function LogOutDialog({ children, onDone }: { children: ReactNode; onDone?: () => void }) {
  const logOut = useLogOut();
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log out?</DialogTitle>
          <DialogDescription>To log in again, you need your phone number and password.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
          <Button variant="destructive" disabled={logOut.isPending} onClick={() => logOut.mutate(undefined, { onSettled: onDone })}>
            {logOut.isPending && <Spinner aria-hidden="true" />}
            Log out
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The last group on every account page. */
export function LogOutGroup() {
  return (
    <AccountGroup label="Log out">
      <li>
        <LogOutDialog>
          <button
            type="button"
            className="flex min-h-60 w-full items-center gap-17 px-17 py-10 text-left outline-none hover:bg-surface-high focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-surface-high"
          >
            <LogOutIcon aria-hidden="true" className="size-20 shrink-0 text-danger-strong" />
            <span className="text-16 font-semibold text-danger-strong">Log out</span>
          </button>
        </LogOutDialog>
      </li>
    </AccountGroup>
  );
}

// ---------------------------------------------------------------- Edit details

type DetailErrors = { fullName?: string; email?: string; form?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Sheet to change name and email. Phone stays as it is: it is how people log in. */
export function EditDetailsSheet({
  user,
  open,
  onOpenChange,
}: {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-w-[560px]">
        {/* Mounted fresh each time the sheet opens, so the fields start from the saved values. */}
        {open && <DetailsForm user={user} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function DetailsForm({ user, onDone }: { user: User; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email ?? '');
  const [errors, setErrors] = useState<DetailErrors>({});

  const save = useMutation({
    mutationFn: (body: { fullName: string; email: string }) => unwrap(api.PATCH('/me', { body })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      toast.success('Details saved');
      onDone();
    },
    onError: (error) =>
      setErrors(
        error instanceof ApiError && error.status === 422
          ? error.fieldErrors
          : { form: 'We could not save your details. Check your internet connection and try again.' },
      ),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = fullName.trim();
    const mail = email.trim();
    const next: DetailErrors = {
      fullName: name.length < 2 ? 'Enter your full name.' : undefined,
      email: mail && !EMAIL.test(mail) ? 'Enter an email address like name@example.com.' : undefined,
    };
    setErrors(next);
    if (next.fullName || next.email) return;
    save.mutate({ fullName: name, email: mail });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="contents">
      <SheetHeader>
        <SheetTitle>Your details</SheetTitle>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-17">
        <Field data-invalid={!!errors.fullName || undefined}>
          <FieldLabel htmlFor="account-name">Full name</FieldLabel>
          <Input
            id="account-name"
            autoComplete="name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              setErrors((x) => ({ ...x, fullName: undefined }));
            }}
            aria-invalid={!!errors.fullName || undefined}
          />
          <FieldError errors={[errors.fullName ? { message: errors.fullName } : undefined]} />
        </Field>
        <Field data-invalid={!!errors.email || undefined}>
          <FieldLabel htmlFor="account-email">Email (optional)</FieldLabel>
          <Input
            id="account-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors((x) => ({ ...x, email: undefined }));
            }}
            aria-invalid={!!errors.email || undefined}
          />
          <FieldError errors={[errors.email ? { message: errors.email } : undefined]} />
        </Field>
        <FieldDescription>You log in with your phone number, so it cannot be changed here.</FieldDescription>
      </SheetBody>
      <SheetFooter>
        {errors.form && (
          <p role="alert" className="text-13 text-danger-strong">
            {errors.form}
          </p>
        )}
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending && <Spinner aria-hidden="true" />}
          {save.isPending ? 'Saving…' : 'Save changes'}
        </Button>
      </SheetFooter>
    </form>
  );
}
