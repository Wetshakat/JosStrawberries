import { Link, Navigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, PencilIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDay, formatKg } from '@/lib/format';
import { shortPlace } from '@/lib/places';
import { FarmerPage } from './FarmerLayout';
import { paths, produceTypesQuery } from './coldRoomSearch';
import { readTripSearch, tripToParams, type TripSearch } from './tripSearch';

export const tripWhen = (s: Pick<TripSearch, 'date' | 'time'>) =>
  `${formatDay(s.date)}, ${s.time}`;

export function VehicleResultsPage() {
  const [params] = useSearchParams();
  const search = readTripSearch(params);
  if (!search) return <Navigate to={`${paths.search}?type=MOBILE`} replace />;
  return <Results search={search} />;
}

function Results({ search }: { search: TripSearch }) {
  const produceTypes = useQuery(produceTypesQuery());
  const produceName =
    produceTypes.data?.data.find((p) => p.id === search.produce)?.name ?? search.produce;
  const route = `${shortPlace(search.pickup)} to ${shortPlace(search.dropoff)}`;
  const editHref = `${paths.search}?${tripToParams(search)}`;

  return (
    <FarmerPage withTabBar className="gap-17 pt-17">
      <div className="flex items-center gap-10">
        <Button asChild variant="secondary" size="icon" className="rounded-full">
          <Link to={editHref} aria-label="Back to search">
            <ArrowLeftIcon aria-hidden="true" />
          </Link>
        </Button>
        <Link
          to={editHref}
          className="flex min-h-44 min-w-0 flex-1 items-center gap-10 rounded-full bg-surface py-6 pr-17 pl-17 hover:bg-surface-high"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-16 font-medium">{route}</span>
            <span className="truncate text-13 text-muted-foreground">
              {produceName} · {formatKg(search.kg)} · {tripWhen(search)}
            </span>
          </span>
          <PencilIcon aria-hidden="true" className="size-20 shrink-0" />
          <span className="sr-only">Change search</span>
        </Link>
      </div>

      <section className="flex flex-col items-start gap-10 rounded-17 bg-surface p-17">
        <h1 className="text-20 font-semibold">Vehicle search is not available yet</h1>
        <p className="text-16 text-muted-foreground">
          The current backend does not yet support searching for mobile transport vehicles.
          Your search details are still available, but we cannot confirm vehicle availability
          or show trip prices.
        </p>
        <Button asChild variant="secondary" className="mt-6">
          <Link to={editHref}>Change search</Link>
        </Button>
      </section>
    </FarmerPage>
  );
}
