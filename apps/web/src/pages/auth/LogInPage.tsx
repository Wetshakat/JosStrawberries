import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { setTokens } from '@/lib/auth';
import { homeFor, meQuery, safeNext } from '@/lib/session';
import { OnboardingPage, PasswordInput } from '../owner/onboarding/OnboardingPage';

type Errors = Partial<Record<'identifier' | 'password' | 'form', string>>;

// Log in for all roles: farmer/customer, owner/merchant, transporter, admin.
// The backend accepts email OR phone number as the identifier.
export function LogInPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const next = params.get('next');
  const [errors, setErrors] = useState<Errors>({});

  const logIn = useMutation({
    mutationFn: (body: { identifier: string; password: string }) =>
      unwrap(api.POST('/auth/login', { body })),
    onSuccess: async (res) => {
      setTokens(res as { accessToken?: string; token?: string });
      const me = await queryClient.fetchQuery({ ...meQuery(), staleTime: 0 });
      navigate(homeFor(me, next), { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 403) {
        setErrors({ form: 'Your account has been deactivated. Contact support.' });
      } else {
        setErrors({
          form:
            error instanceof ApiError && error.status === 401
              ? 'Email/phone or password is wrong.'
              : 'We could not log you in. Check your internet connection and try again.',
        });
      }
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const identifier = String(form.get('identifier') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const next: Errors = {};
    if (!identifier) next.identifier = 'Enter your email address or phone number.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length === 0) logIn.mutate({ identifier, password });
  }

  const withNext = (path: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

  return (
    <OnboardingPage
      back={safeNext(next, '/')}
      title="Log in"
      intro="Use the email address or phone number you signed up with."
      onSubmit={onSubmit}
      actions={
        <>
          {errors.form && (
            <p role="alert" className="text-13 text-danger-strong">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" disabled={logIn.isPending}>
            {logIn.isPending && <Spinner />}
            {logIn.isPending ? 'Logging in…' : 'Log in'}
          </Button>
          <div className="flex flex-col items-center text-13 text-muted-foreground">
            <p>
              New here?{' '}
              <Link
                to={withNext('/register')}
                className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4"
              >
                Create an account
              </Link>
            </p>
            <p>
              Own a cold room or refrigerated vehicle?{' '}
              <Link
                to={withNext('/register')}
                className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4"
              >
                List it
              </Link>
            </p>
          </div>
        </>
      }
    >
      <div className="flex flex-col gap-17">
        <Field data-invalid={!!errors.identifier || undefined}>
          <FieldLabel htmlFor="login-identifier">Email or phone number</FieldLabel>
          <Input
            id="login-identifier"
            name="identifier"
            type="text"
            inputMode="email"
            autoComplete="username"
            placeholder="e.g. user@example.com or 08012345678"
            aria-invalid={!!errors.identifier || undefined}
          />
          <FieldError errors={[errors.identifier ? { message: errors.identifier } : undefined]} />
        </Field>
        <Field data-invalid={!!errors.password || undefined}>
          <FieldLabel htmlFor="login-password">Password</FieldLabel>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password || undefined}
          />
          <FieldError errors={[errors.password ? { message: errors.password } : undefined]} />
        </Field>
      </div>
    </OnboardingPage>
  );
}
