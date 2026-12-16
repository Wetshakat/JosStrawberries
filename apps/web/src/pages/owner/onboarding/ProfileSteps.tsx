import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { CircleCheckIcon, CircleIcon, PackageIcon, SnowflakeIcon, TruckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ownerPaths } from '@/lib/session';
import type { OwnerUnitTypes } from '@/lib/types';
import { cn } from '@/lib/utils';
import { OnboardingPage, useMe } from './OnboardingPage';

// The choice from step 2 waits here until the business details are saved with it.
const UNIT_TYPES_KEY = 'jsg.onboarding.unitTypes';
const savedUnitTypes = () => sessionStorage.getItem(UNIT_TYPES_KEY) as OwnerUnitTypes | null;

const CHOICES: { value: OwnerUnitTypes; title: string; description: string; icon: typeof SnowflakeIcon }[] = [
  { value: 'STATIONARY', title: 'Cold rooms', description: 'Rooms where farmers store produce for days or weeks.', icon: SnowflakeIcon },
  { value: 'MOBILE', title: 'Refrigerated vehicles', description: 'Vans or trucks that carry produce cold to market.', icon: TruckIcon },
  { value: 'BOTH', title: 'Both', description: 'I have cold rooms and refrigerated vehicles.', icon: PackageIcon },
];

// Figma "Owner / 3 What do you have" (step 2 of 4). Choice cards: DD-024.
export function UnitTypesStep() {
  const me = useMe();
  const navigate = useNavigate();
  const [choice, setChoice] = useState<OwnerUnitTypes | null>(savedUnitTypes() ?? me.ownerProfile?.unitTypes ?? null);
  const [error, setError] = useState<string>();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!choice) {
      setError('Choose what you want to list.');
      return;
    }
    sessionStorage.setItem(UNIT_TYPES_KEY, choice);
    navigate(ownerPaths.business);
  }

  return (
    <OnboardingPage
      step={2}
      back={ownerPaths.verify}
      title="What do you have?"
      intro="Choose what you want to list. You can add the other kind later."
      onSubmit={onSubmit}
      actions={
        <Button type="submit" size="lg">
          Continue
        </Button>
      }
    >
      <fieldset className="flex flex-col gap-10" aria-describedby={error ? 'unit-types-error' : undefined}>
        <legend className="sr-only">What do you have?</legend>
        {CHOICES.map((c) => {
          const checked = choice === c.value;
          const Icon = c.icon;
          return (
            <label
              key={c.value}
              className={cn(
                'flex cursor-pointer items-center gap-17 rounded-17 border-2 p-17 press-card has-focus-visible:ring-2 has-focus-visible:ring-ring',
                checked ? 'border-primary bg-primary-soft' : 'border-transparent bg-surface hover:bg-surface-high',
              )}
            >
              <input
                type="radio"
                name="unitTypes"
                value={c.value}
                checked={checked}
                onChange={() => {
                  setChoice(c.value);
                  setError(undefined);
                }}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="size-27 shrink-0 text-brand-500" />
              <span className="flex flex-1 flex-col gap-4">
                <span className="text-16 font-semibold">{c.title}</span>
                <span className="text-13 text-muted-foreground">{c.description}</span>
              </span>
              {checked ? (
                <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-primary-strong" />
              ) : (
                <CircleIcon aria-hidden="true" className="size-20 shrink-0 text-muted-foreground" />
              )}
            </label>
          );
        })}
      </fieldset>
      {error && (
        <p id="unit-types-error" role="alert" className="-mt-10 text-13 text-danger-strong">
          {error}
        </p>
      )}
    </OnboardingPage>
  );
}

// Business profile updates are not supported by the current backend.
export function BusinessStep() {
  return <Navigate to={ownerPaths.home} replace />;
}
