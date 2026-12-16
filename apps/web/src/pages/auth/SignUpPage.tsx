import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { setTokens } from '@/lib/auth';
import { homeFor, meQuery, safeNext } from '@/lib/session';
import { OnboardingPage, PasswordInput } from '../owner/onboarding/OnboardingPage';

type Errors = Partial<Record<'fullName' | 'businessName' | 'contact' | 'password' | 'form', string>>;

const copy = {
  OWNER: {
    title: 'List your cold storage',
    intro: 'Create a merchant account. Farmers near you can then book your cold rooms.',
  },
  FARMER: {
    title: 'Create your account',
    intro: 'Book cold storage near your farm.',
  },
  TRANSPORTER: {
    title: 'Register as a transporter',
    intro: 'List your refrigerated vehicle and accept transport requests.',
  },
};

// Registration page. Role controls the copy.
// OWNER = MERCHANT in the backend, FARMER = CUSTOMER, TRANSPORTER = TRANSPORTER.
export function SignUpPage({ role }: { role: 'OWNER' | 'FARMER' | 'TRANSPORTER' }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const location = useLocation();
  const kept = (location.state ?? {}) as { fullName?: string };
  const [errors, setErrors] = useState<Errors>({});
  const next = params.get('next');

  const register = useMutation({
    mutationFn: (body: { fullName: string; contact: string; password: string; businessName?: string }) => {
      const isEmail = body.contact.includes('@');
      return unwrap(
        api.POST('/auth/register', {
          body: {
            fullName: body.fullName,
            ...(isEmail ? { email: body.contact } : { phone: body.contact }),
            password: body.password,
            role,
            ...(role === 'OWNER' ? { businessName: body.businessName } : {}),
          },
        }),
      );
    },
    onSuccess: (res) => {
      setTokens(res as { accessToken?: string; token?: string });
      queryClient.setQueryData(['me'], null);
      void queryClient.invalidateQueries({ queryKey: ['me'] });
      queryClient.fetchQuery({ ...meQuery(), staleTime: 0 }).then((me) => {
        navigate(homeFor(me, next), { replace: true });
      });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ contact: 'An account with this email or phone number already exists. Log in instead.' });
      } else if (error instanceof ApiError && error.status === 422) {
        setErrors({ form: error.message });
      } else {
        setErrors({ form: 'We could not create your account. Check your internet connection and try again.' });
      }
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get('fullName') ?? '').trim();
    const contact = String(form.get('contact') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const businessName = String(form.get('businessName') ?? '').trim();
    const next: Errors = {};
    if (fullName.length < 2) next.fullName = 'Enter your full name.';
    if (role === 'OWNER' && businessName.length < 2) next.businessName = 'Enter your business name.';
    if (!contact) next.contact = 'Enter your email address or phone number.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    setErrors(next);
    if (Object.keys(next).length === 0) register.mutate({ fullName, contact, password, businessName });
  }

  const logInHref = next ? `/login?next=${encodeURIComponent(next)}` : '/login';
  const c = copy[role];

  return (
    <OnboardingPage
      step={role === 'OWNER' ? 1 : undefined}
      back={role === 'OWNER' ? '/' : safeNext(next, '/farmer/search')}
      title={c.title}
      intro={c.intro}
      onSubmit={onSubmit}
      actions={
        <>
          {errors.form && (
            <p role="alert" className="text-13 text-danger-strong">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" disabled={register.isPending}>
            {register.isPending && <Spinner />}
            {register.isPending ? 'Creating account…' : 'Create account'}
          </Button>
          <p className="text-center text-13 text-muted-foreground">
            Already have an account?{' '}
            <Link
              to={logInHref}
              className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4"
            >
              Log in
            </Link>
          </p>
        </>
      }
    >
      <div className="flex flex-col gap-17">
        <Field data-invalid={!!errors.fullName || undefined}>
          <FieldLabel htmlFor="signup-name">Full name</FieldLabel>
          <Input
            id="signup-name"
            name="fullName"
            autoComplete="name"
            defaultValue={kept.fullName}
            aria-invalid={!!errors.fullName || undefined}
          />
          <FieldError errors={[errors.fullName ? { message: errors.fullName } : undefined]} />
        </Field>
        {role === 'OWNER' && (
          <Field data-invalid={!!errors.businessName || undefined}>
            <FieldLabel htmlFor="signup-business-name">Business name</FieldLabel>
            <Input
              id="signup-business-name"
              name="businessName"
              autoComplete="organization"
              aria-invalid={!!errors.businessName || undefined}
            />
            <FieldError errors={[errors.businessName ? { message: errors.businessName } : undefined]} />
          </Field>
        )}
        <Field data-invalid={!!errors.contact || undefined}>
          <FieldLabel htmlFor="signup-contact">Email or phone number</FieldLabel>
          <Input
            id="signup-contact"
            name="contact"
            type="text"
            inputMode="email"
            autoComplete="username"
            placeholder="e.g. user@example.com or 08012345678"
            aria-invalid={!!errors.contact || undefined}
          />
          {errors.contact ? (
            <FieldError errors={[{ message: errors.contact }]} />
          ) : (
            <FieldDescription>At least one of email or phone number is required.</FieldDescription>
          )}
        </Field>
        <Field data-invalid={!!errors.password || undefined}>
          <FieldLabel htmlFor="signup-password">Password</FieldLabel>
          <PasswordInput
            id="signup-password"
            name="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password || undefined}
          />
          {errors.password ? (
            <FieldError errors={[{ message: errors.password }]} />
          ) : (
            <FieldDescription>Use at least 8 characters.</FieldDescription>
          )}
        </Field>
      </div>
    </OnboardingPage>
  );
}
