import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, CircleCheckIcon, MapPinIcon, MessageSquareIcon, ShieldCheckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { daysBetween, formatDayRange, formatKg, formatMoney } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { UnitPhoto } from './ColdRoomResultsPage';
import { paths, produceTypesQuery, readSearch, searchToParams, type ColdRoomSearch } from './coldRoomSearch';
import { DetailRow, startPayment } from './bookingShared';
import { useFarmer } from './FarmerGate';

// Review and pay (PRD F5, F6). The API quote is the binding price.
export function BookReviewPage() {
  const { unitId = '' } = useParams();
  const [params] = useSearchParams();
  const search = readSearch(params);
  if (!search) return <Navigate to={paths.unit(unitId)} replace />;
  return <Review unitId={unitId} search={search} />;
}

function Review({ unitId, search }: { unitId: string; search: ColdRoomSearch }) {
  const me = useFarmer();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const detailsHref = `${paths.unit(unitId)}?${searchToParams(search)}`;

  const unit = useQuery({
    queryKey: ['unit', unitId],
    queryFn: () => unwrap(api.GET('/units/{id}', { params: { path: { id: unitId } } })),
  });
  const produceTypes = useQuery(produceTypesQuery());
  const body = {
    unitId,
    produceTypeId: search.produce,
    quantityKg: search.kg,
    startDate: search.from,
    endDate: search.to,
  };
  const quote = useQuery({
    queryKey: ['quote', body],
    queryFn: () => unwrap(api.POST('/bookings/quote', { body })),
    staleTime: 0,
  });

  const book = useMutation({
    mutationFn: async () => {
      const booking = await unwrap(api.POST('/bookings', { body }));
      queryClient.setQueryData(['booking', booking.id], booking);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      try {
        await startPayment(booking.id);
      } catch {
        // The booking exists, so paying again starts from the booking itself.
        navigate(paths.booking(booking.id), { state: { payError: true } });
      }
    },
  });

  const produce = produceTypes.data?.data.find((p) => p.id === search.produce);
  const days = daysBetween(search.from, search.to);
  const price = quote.data?.available ? quote.data.price : undefined;
  const location = unit.data?.stationary?.location;

  return (
    <>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-27 px-17 pt-17 pb-116">
        <div className="flex flex-col items-start gap-17">
          <Button asChild variant="secondary" size="icon" className="rounded-full">
            <Link to={detailsHref} aria-label="Back to the cold room">
              <ArrowLeftIcon aria-hidden="true" />
            </Link>
          </Button>
          <h1 className="text-26 font-bold">Review and pay</h1>
        </div>

        {unit.isPending ? (
          <Skeleton className="h-72 w-full rounded-17" />
        ) : unit.data ? (
          <div className="flex items-center gap-17">
            <div className="size-72 shrink-0 overflow-hidden rounded-10">
              <UnitPhoto src={unit.data.photos[0]} className="h-full" />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-16 font-semibold">{unit.data.name}</p>
              <p className="text-13 text-muted-foreground">{unit.data.ownerName}</p>
              {location && (
                <p className="flex items-center gap-4 text-13">
                  <MapPinIcon aria-hidden="true" className="size-14 shrink-0" />
                  <span className="truncate">
                    {location.address}
                    {location.lga ? `, ${location.lga}` : ''}
                  </span>
                </p>
              )}
            </div>
          </div>
        ) : null}

        <section aria-labelledby="your-booking" className="flex flex-col gap-10 rounded-17 bg-surface p-17">
          <div className="flex items-center justify-between gap-10">
            <h2 id="your-booking" className="text-20 font-semibold">
              Your booking
            </h2>
            <Link
              to={`${paths.search}?${searchToParams(search)}`}
              className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4"
            >
              Change
            </Link>
          </div>
          <dl className="flex flex-col gap-10">
            <DetailRow label="Produce">{produce?.name ?? search.produce}</DetailRow>
            <DetailRow label="Amount">{formatKg(search.kg)}</DetailRow>
            <DetailRow label="Dates">
              {formatDayRange(search.from, search.to).replace('–', ' to ')} · {days} {days === 1 ? 'day' : 'days'}
            </DetailRow>
          </dl>
        </section>

        <section aria-labelledby="price" aria-busy={quote.isPending} className="flex flex-col gap-10">
          <h2 id="price" className="text-20 font-semibold">
            Price
          </h2>
          {quote.isPending ? (
            <div className="flex flex-col gap-10">
              <Skeleton className="h-24 w-full rounded-6" />
              <Skeleton className="h-28 w-1/2 self-end rounded-6" />
            </div>
          ) : quote.isError ? (
            <div role="alert" className="flex flex-col items-start gap-10">
              <p className="text-16">We could not get the price. Check your internet connection and try again.</p>
              <Button variant="secondary" onClick={() => quote.refetch()}>
                Try again
              </Button>
            </div>
          ) : !quote.data.available ? (
            <div role="alert" className="flex flex-col items-start gap-10 rounded-17 bg-danger-soft p-17">
              <p className="text-16 font-semibold text-danger-strong">You cannot book this cold room for these dates</p>
              <p className="text-16">{quote.data.reason ?? 'It does not have enough free space.'}</p>
              <Button asChild variant="secondary">
                <Link to={`${paths.results}?${searchToParams(search)}`}>See other cold rooms</Link>
              </Button>
            </div>
          ) : (
            <dl className="flex flex-col gap-10">
              {quote.data.price!.lines.map((line) => (
                <DetailRow key={line.label} label={line.label}>
                  {formatMoney(line.amount)}
                </DetailRow>
              ))}
              <Separator />
              <DetailRow label="Total" strong>
                {formatMoney(quote.data.price!.total)}
              </DetailRow>
            </dl>
          )}
        </section>

        <ul className="flex flex-col gap-10 text-13">
          <li className="flex gap-10">
            <ShieldCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            We hold your money and pay the owner after you collect your produce.
          </li>
          <li className="flex gap-10">
            <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            Cancel before check-in for a full refund.
          </li>
          <li className="flex gap-10">
            <MessageSquareIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            {me.user.phone
              ? `We text your booking code to ${formatPhone(me.user.phone)}.`
              : 'We will send your booking confirmation.'}
          </li>
        </ul>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 bg-field px-17 pt-10 pb-[max(17px,env(safe-area-inset-bottom))] shadow-float">
        <div className="mx-auto flex max-w-[526px] flex-col gap-10">
          {book.isError && (
            <p role="alert" className="text-13 text-danger-strong">
              {book.error instanceof ApiError && book.error.status === 409
                ? 'This cold room no longer has space for your dates. Choose another room.'
                : 'We could not create your booking. Check your internet connection and try again.'}
            </p>
          )}
          <Button size="lg" disabled={!price || book.isPending} onClick={() => book.mutate()}>
            {book.isPending ? (
              <>
                <Spinner aria-hidden="true" /> Opening payment…
              </>
            ) : price ? (
              `Pay ${formatMoney(price.total)}`
            ) : (
              'Pay'
            )}
          </Button>
          <p className="text-center text-13 text-muted-foreground">You pay on a secure payment page.</p>
        </div>
      </div>
    </>
  );
}
