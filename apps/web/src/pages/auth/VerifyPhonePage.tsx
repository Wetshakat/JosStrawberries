import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { homeFor, isLoggedOut, meQuery, ownerPaths } from '@/lib/session';
import { OnboardingPage } from '../owner/onboarding/OnboardingPage';

export function VerifyPhonePage() {
  const me = useQuery(meQuery());
  const navigate = useNavigate();
  const [params] = useSearchParams();

  if (me.isPending) return <Skeleton aria-label="Loading" className="m-17 h-116 rounded-17" />;
  if (me.isError) {
    return <Navigate to={isLoggedOut(me.error) ? '/login' : '/'} replace />;
  }

  const isOwner = me.data.user.role === 'OWNER';

  return (
    <OnboardingPage
      step={isOwner ? 1 : undefined}
      back={isOwner ? ownerPaths.signUp : '/'}
      title="Phone verification unavailable"
      intro="Your account has been created successfully. Phone verification by SMS is not currently supported."
      actions={
        <Button
          type="button"
          size="lg"
          onClick={() => navigate(homeFor(me.data, params.get('next')), { replace: true })}
        >
          Continue
        </Button>
      }
    >
      <p className="text-14 text-muted-foreground">
        You can continue using your account. Your phone number has not been verified.
      </p>
    </OnboardingPage>
  );
}
