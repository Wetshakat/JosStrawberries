import { Link, Navigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatKg } from '@/lib/format';
import { paths, produceTypesQuery } from './coldRoomSearch';
import { DetailRow } from './bookingShared';
import { readTripSearch, tripPaths, tripToParams, type TripSearch } from './tripSearch';
import { tripWhen } from './VehicleResultsPage';

export function TripReviewPage() {
  const [params] = useSearchParams();
  const search = readTripSearch(params);
  if (!search) return <Navigate to={`${paths.search}?type=MOBILE`} replace />;
  return <Review search={search} />;
}

function Review({ search }: { search: TripSearch }) {
  const produceTypes = useQuery(produceTypesQuery());
  const produce = produceTypes.data?.data.find((p) => p.id === search.produce);
  const resultsHref = `${tripPaths.results}?${tripToParams(search)}`;

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-27 px-17 pt-17 pb-40">
      <div className="flex flex-col items-start gap-17">
        <Button asChild variant="secondary" size="icon" className="rounded-full">
          <Link to={resultsHref} aria-label="Back to vehicle search">
            <ArrowLeftIcon aria-hidden="true" />
          </Link>
        </Button>
        <h1 className="text-26 font-bold">Review trip</h1>
      </div>

      <section aria-labelledby="your-trip" className="flex flex-col gap-10 rounded-17 bg-surface p-17">
        <div className="flex items-center justify-between gap-10">
          <h2 id="your-trip" className="text-20 font-semibold">Your trip</h2>
          <Link
            to={`${paths.search}?${tripToParams(search)}`}
            className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4"
          >
            Change
          </Link>
        </div>
        <dl className="flex flex-col gap-10">
          <DetailRow label="Pickup">{search.pickup}</DetailRow>
          <DetailRow label="Drop-off">{search.dropoff}</DetailRow>
          <DetailRow label="Pickup time">{tripWhen(search)}</DetailRow>
          <DetailRow label="Produce">
            {formatKg(search.kg)} {(produce?.name ?? search.produce).toLowerCase()}
          </DetailRow>
        </dl>
      </section>

      <section className="flex flex-col items-start gap-10 rounded-17 bg-surface p-17">
        <h2 className="text-20 font-semibold">Mobile booking is not available yet</h2>
        <p className="text-16 text-muted-foreground">
          The current backend does not yet support mobile trip quotes, bookings, or payments.
          No booking or payment has been made.
        </p>
        <Button asChild variant="secondary" className="mt-6">
          <Link to={resultsHref}>Back to vehicle search</Link>
        </Button>
      </section>
    </main>
  );
}
