import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { PlusIcon, SnowflakeIcon, TruckIcon } from 'lucide-react';
import { RevealList } from '@/components/motion';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatKg, formatMoney } from '@/lib/format';
import { ownerPaths } from '@/lib/session';
import { unitStatusLook } from '@/lib/status';
import type { Unit } from '@/lib/types';
import { OwnerPage } from './OwnerLayout';
import { ownerUnitsQuery } from './ownerShared';

// The owner's units with status and live temperature (PRD O3, O9).
// Editing and pausing a unit come later.
export function OwnerUnitsPage() {
  const units = useQuery(ownerUnitsQuery());
  return (
    <OwnerPage>
      <div className="flex items-center justify-between gap-10">
        <h1 className="text-26 font-bold">Units</h1>
        <Button asChild variant="secondary">
          <Link to={ownerPaths.newUnit}>
            <PlusIcon aria-hidden="true" />
            Add a unit
          </Link>
        </Button>
      </div>
      {units.isPending ? (
        <div aria-busy="true" aria-label="Loading units" className="flex flex-col gap-10">
          <Skeleton className="h-116 w-full rounded-17" />
          <Skeleton className="h-116 w-full rounded-17" />
        </div>
      ) : units.isError ? (
        <div role="alert" className="flex flex-col items-start gap-10">
          <p className="text-16">We could not load your units. Check your internet connection and try again.</p>
          <Button variant="secondary" onClick={() => units.refetch()}>
            Try again
          </Button>
        </div>
      ) : units.data.data.length === 0 ? (
        <div className="flex flex-col items-center gap-10 px-17 py-44 text-center">
          <p className="text-20 font-semibold">No units yet</p>
          <p className="text-16 text-muted-foreground">Add a cold room or a vehicle so farmers can book it.</p>
          <Button asChild className="mt-6">
            <Link to={ownerPaths.newUnit}>Add a unit</Link>
          </Button>
        </div>
      ) : (
        <RevealList className="flex flex-col gap-10">
          {units.data.data.map((u) => (
            <li key={u.id}>
              <UnitCard unit={u} />
            </li>
          ))}
        </RevealList>
      )}
    </OwnerPage>
  );
}

function UnitCard({ unit: u }: { unit: Unit }) {
  const Icon = u.type === 'STATIONARY' ? SnowflakeIcon : TruckIcon;
  const price = u.stationary
    ? `${formatMoney(u.stationary.pricePerKgPerDay)} per kg a day`
    : u.mobile
      ? `${formatMoney(u.mobile.baseFee)} trip fee + ${formatMoney(u.mobile.pricePerKm)} per km`
      : '';
  return (
    <div className="flex flex-col gap-10 rounded-17 bg-surface p-17">
      <div className="flex items-start gap-10">
        <span className="flex size-44 shrink-0 items-center justify-center rounded-full bg-primary-soft">
          <Icon aria-hidden="true" className="size-20 text-primary-strong" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start justify-between gap-10">
            <p className="text-16 font-semibold">{u.name}</p>
            <StatusBadge look={unitStatusLook(u.status)} className="shrink-0" />
          </div>
          <p className="text-13 text-muted-foreground">
            {u.type === 'STATIONARY' ? 'Cold room' : u.mobile?.vehicleType ?? 'Vehicle'} · {formatKg(u.capacityKg)}
          </p>
          <p className="text-13">{price}</p>
        </div>
      </div>
      {u.deviceId && u.status === 'ACTIVE' && <p className="border-t border-border pt-10 text-13 text-muted-foreground">Live sensor readings are not available yet.</p>}
    </div>
  );
}
