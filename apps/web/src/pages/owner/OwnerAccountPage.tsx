import { Link } from 'react-router';
import { ArrowLeftIcon, MailIcon, PhoneIcon, UserRoundIcon } from 'lucide-react';
import { AccountGroup, AccountHeader, AccountRow, LogOutGroup } from '@/components/account';
import { Button } from '@/components/ui/button';
import { formatPhone } from '@/lib/phone';
import { ownerPaths } from '@/lib/session';
import { HelpGroup } from '../farmer/FarmerAccountPage';
import { OwnerPage } from './OwnerLayout';
import { useMe } from './onboarding/OnboardingPage';

export function OwnerAccountPage() {
  const me = useMe();
  const user = me.user;

  return (
    <OwnerPage>
      <div className="flex items-center gap-6">
        <Button asChild variant="ghost" size="icon" className="-ml-10">
          <Link to={ownerPaths.home} aria-label="Back to home">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <h1 className="text-26 font-bold">Account</h1>
      </div>
      <AccountHeader user={user} />
      <AccountGroup title="Your details">
        <AccountRow icon={UserRoundIcon} label="Name" value={user.fullName} />
        <AccountRow icon={PhoneIcon} label="Phone" value={formatPhone(user.phone)} />
        <AccountRow icon={MailIcon} label="Email" value={user.email ?? 'Not provided'} />
      </AccountGroup>
      <p className="text-13 text-muted-foreground">
        Editing account and business details is not yet supported.
      </p>
      <HelpGroup />
      <LogOutGroup />
    </OwnerPage>
  );
}
