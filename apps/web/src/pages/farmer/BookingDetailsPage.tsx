import { useState, type ReactNode } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, CheckIcon, CircleCheckIcon, CopyIcon } from 'lucide-react';
import { SuccessMoment } from '@/components/motion';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatDateTime, formatDayRange, formatKg, formatMoney } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { bookingStatusLook } from '@/lib/status';
import type { Booking } from '@/lib/types';
import { cn } from '@/lib/utils';
import { paths, produceTypesQuery } from './coldRoomSearch';
import { bookingQuery, DetailRow, formatTime, startPayment, useNow } from './bookingShared';
import { useFarmer } from './FarmerGate';

// One booking (PRD F7, F8). Right after payment (?paid=1) it opens with the
// confirmation and the booking code the farmer shows at the cold room.
export function BookingDetailsPage() {
  const { id = '' } = useParams();
  const booking = useQuery(bookingQuery(id));

  if (booking.isPending) {
    return (
      <main aria-busy="true" aria-label="Loading booking" className="mx-auto flex max-w-[560px] flex-col gap-17 p-17">
        <Skeleton className="size-44 rounded-full" />
        <Skeleton className="h-32 w-2/3 rounded-6" />
        <Skeleton className="h-116 w-full rounded-17" />
        <Skeleton className="h-116 w-full rounded-17" />
      </main>
    );
  }
  if (booking.isError) {
    const gone = booking.error instanceof ApiError && [403, 404].includes(booking.error.status);
    return (
      <main role="alert" className="mx-auto flex max-w-[560px] flex-col items-start gap-10 p-17">
        <h1 className="text-20 font-semibold">{gone ? 'We could not find this booking' : 'We could not load this booking'}</h1>
        <p className="text-16 text-muted-foreground">
          {gone ? 'Check the link, or open it from your bookings.' : 'Check your internet connection and try again.'}
        </p>
        <div className="flex gap-10">
          {!gone && <Button onClick={() => booking.refetch()}>Try again</Button>}
          <Button asChild variant="secondary">
            <Link to={paths.bookings}>My bookings</Link>
          </Button>
        </div>
      </main>
    );
  }
  return <Details booking={booking.data} />;
}

function Details({ booking }: { booking: Booking }) {
  const me = useFarmer();
  const [params] = useSearchParams();
  const location = useLocation();
  const payError = (location.state as { payError?: boolean } | null)?.payError === true;
  const produceTypes = useQuery(produceTypesQuery());
  const unit = useQuery({
    queryKey: ['unit', booking.unit.id],
    queryFn: () => unwrap(api.GET('/units/{id}', { params: { path: { id: booking.unit.id } } })),
  });
  const pay = useMutation({ mutationFn: () => startPayment(booking.id) });

  const produce = produceTypes.data?.data.find((p) => p.id === booking.produceTypeId);
  const trip = booking.type === 'MOBILE';
  const justPaid = params.get('paid') === '1' && ['CONFIRMED', 'AWAITING_OWNER'].includes(booking.status);
  const showCode =
    ['AWAITING_OWNER', 'CONFIRMED'].includes(booking.status) || (booking.status === 'IN_PROGRESS' && !trip);
  const live = ['CONFIRMED', 'IN_PROGRESS'].includes(booking.status) && !!unit.data?.deviceId;
  const place = unit.data?.stationary?.location;

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-27 px-17 pt-17 pb-72">
      <Button asChild variant="secondary" size="icon" className="rounded-full">
        <Link to={paths.bookings} aria-label="Back to my bookings">
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
      </Button>

      {justPaid ? (
        <SuccessMoment className="flex flex-col items-start gap-10">
          <span
            data-success-icon
            className="flex size-72 items-center justify-center rounded-full bg-success-soft text-success-strong"
          >
            <CircleCheckIcon aria-hidden="true" className="size-33" />
          </span>
          <h1 data-success-text className="text-26 font-bold">
            {booking.status === 'CONFIRMED' ? 'Booking confirmed' : 'Payment received'}
          </h1>
          <p data-success-text className="text-16 text-muted-foreground">
            {booking.status === 'CONFIRMED'
              ? `${booking.unit.name} is ready for your produce.${me.user.phone ? ` We sent your booking code to ${formatPhone(me.user.phone)}.` : ''}`
              : `We sent your trip to ${booking.unit.ownerName}. We text you when they accept.`}
          </p>
        </SuccessMoment>
      ) : (
        <div className="flex flex-col items-start gap-6">
          <h1 className="text-26 font-bold">{booking.unit.name}</h1>
          <p className="text-16 text-muted-foreground">{booking.unit.ownerName}</p>
          <StatusBadge look={bookingStatusLook(booking.status, booking.type)} className="mt-4" />
        </div>
      )}

      {showCode && (
        <CodeCard
          code={booking.code}
          hint={
            trip
              ? 'Give this code to the driver at pickup.'
              : booking.status === 'IN_PROGRESS'
                ? 'Show this code again when you collect your produce.'
                : 'Show this code at the cold room when you bring your produce.'
          }
        />
      )}

      <StatusNote booking={booking} payError={payError} pay={pay} />

      {live && <p className="text-13 text-muted-foreground">Live temperature readings are not available yet.</p>}

      {trip && booking.mobile ? (
        <Section title="Trip">
          <dl className="flex flex-col gap-10">
            <DetailRow label="Pickup">{booking.mobile.pickup.address}</DetailRow>
            <DetailRow label="Drop-off">{booking.mobile.dropoff.address}</DetailRow>
            <DetailRow label="Pickup time">{formatDateTime(booking.mobile.pickupAt)}</DetailRow>
            <DetailRow label="Distance">{Math.round(booking.mobile.distanceKm)} km</DetailRow>
          </dl>
        </Section>
      ) : (
        <Section title="Cold room">
          <div className="flex flex-col items-start gap-10">
            <p className="text-16">
              {booking.unit.name} · {booking.unit.ownerName}
              {place && (
                <>
                  <br />
                  {place.address}
                  {place.lga ? `, ${place.lga}` : ''}, {place.state}
                </>
              )}
            </p>
            {place && (
              <Button asChild variant="outline">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Maps
                </a>
              </Button>
            )}
          </div>
        </Section>
      )}

      <Section title="Details">
        <dl className="flex flex-col gap-10">
          <DetailRow label="Produce">{produce?.name ?? booking.produceTypeId}</DetailRow>
          <DetailRow label="Amount">{formatKg(booking.quantityKg)}</DetailRow>
          {booking.stationary && (
            <DetailRow label="Dates">
              {formatDayRange(booking.stationary.startDate, booking.stationary.endDate).replace('–', ' to ')} ·{' '}
              {booking.stationary.days} {booking.stationary.days === 1 ? 'day' : 'days'}
            </DetailRow>
          )}
          {!showCode && <DetailRow label="Booking code">{booking.code}</DetailRow>}
        </dl>
      </Section>

      <Section title="Payment">
        <dl className="flex flex-col gap-10">
          {booking.price.lines.map((line) => (
            <DetailRow key={line.label} label={line.label}>
              {formatMoney(line.amount)}
            </DetailRow>
          ))}
          <Separator />
          <DetailRow label="Total" strong>
            {formatMoney(booking.price.total)}
          </DetailRow>
          <DetailRow label="Payment">{paymentWords(booking)}</DetailRow>
        </dl>
      </Section>

      {['PENDING_PAYMENT', 'AWAITING_OWNER', 'CONFIRMED'].includes(booking.status) && <CancelBooking booking={booking} />}
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-10">
      <h2 className="text-20 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function paymentWords({ payment, type }: Booking) {
  switch (payment.status) {
    case 'UNPAID':
      return 'Not paid';
    case 'HELD':
      return type === 'MOBILE' ? 'Paid. We hold it until delivery.' : 'Paid. We hold it until you collect.';
    case 'RELEASED':
      return 'Paid to the owner';
    case 'REFUNDED':
      return 'Refunded to you';
    case 'FAILED':
      return 'Payment failed';
  }
}

function CodeCard({ code, hint }: { code: string; hint: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Some phones block the clipboard. The code stays on screen to read out.
    }
  };
  return (
    <section aria-labelledby="code-label" className="flex flex-col gap-6 rounded-17 bg-primary-soft p-17">
      <p id="code-label" className="text-13 text-muted-foreground">
        Booking code
      </p>
      <div className="flex items-center justify-between gap-10">
        <p className="text-33 font-bold tracking-[0.08em] tabular-nums">{code}</p>
        <Button variant="secondary" onClick={copy} aria-live="polite">
          {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <p className="text-13">{hint}</p>
    </section>
  );
}

const STAGE_WORDS = {
  EN_ROUTE_TO_PICKUP: 'The vehicle is on its way to pick up your produce.',
  PICKED_UP: 'The driver picked up your produce.',
  IN_TRANSIT: 'Your produce is on the way.',
  DELIVERED: 'The owner says your produce arrived. Confirm when you have it.',
} as const;

function StatusNote({
  booking,
  payError,
  pay,
}: {
  booking: Booking;
  payError: boolean;
  pay: { mutate: () => void; isPending: boolean; isError: boolean };
}) {
  useNow();
  const queryClient = useQueryClient();
  const confirm = useMutation({
    mutationFn: () => unwrap(api.POST('/bookings/{id}/confirm-delivery', { params: { path: { id: booking.id } } })),
    onSuccess: (b) => {
      queryClient.setQueryData(['booking', b.id], b);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
  const refunded =
    booking.payment.status === 'REFUNDED'
      ? ` We refunded ${formatMoney(booking.price.total)} to you.`
      : ' You had not paid, so there is nothing to refund.';

  switch (booking.status) {
    case 'PENDING_PAYMENT':
      return (
        <Note tone="warning" title={booking.expiresAt ? `Pay by ${formatTime(booking.expiresAt)} to keep your space` : 'Pay to confirm your booking'}>
          <p>If you do not pay in time, we give the space to another farmer.</p>
          {(payError || pay.isError) && (
            <p role="alert" className="text-danger-strong">
              We could not open the payment page. Check your internet connection and try again.
            </p>
          )}
          <Button size="lg" disabled={pay.isPending} onClick={() => pay.mutate()} className="mt-6">
            {pay.isPending && <Spinner aria-hidden="true" />}
            Pay {formatMoney(booking.price.total)}
          </Button>
        </Note>
      );
    case 'AWAITING_OWNER':
      return (
        <Note tone="info" title={`Waiting for ${booking.unit.ownerName} to accept`}>
          <p>
            {booking.expiresAt
              ? `If they do not answer by ${formatTime(booking.expiresAt)}, we refund you in full.`
              : 'If they do not accept, we refund you in full.'}
          </p>
        </Note>
      );
    case 'IN_PROGRESS':
      if (booking.mobile) {
        const stage = booking.mobile.stage ?? 'EN_ROUTE_TO_PICKUP';
        return (
          <Note tone="info" title="Latest update">
            <p>{STAGE_WORDS[stage]}</p>
            {booking.mobile.stageUpdatedAt && (
              <p className="text-muted-foreground">Updated {formatDateTime(booking.mobile.stageUpdatedAt)}</p>
            )}
            {stage === 'DELIVERED' && (
              <>
                {confirm.isError && (
                  <p role="alert" className="text-danger-strong">
                    We could not save this. Try again.
                  </p>
                )}
                <Button size="lg" disabled={confirm.isPending} onClick={() => confirm.mutate()} className="mt-6">
                  {confirm.isPending && <Spinner aria-hidden="true" />}I have my produce
                </Button>
              </>
            )}
          </Note>
        );
      }
      return (
        <Note tone="info" title="Your produce is in storage">
          <p>
            {booking.stationary?.checkedInAt
              ? `Checked in ${formatDateTime(booking.stationary.checkedInAt)}.`
              : 'The owner checked in your produce.'}
          </p>
        </Note>
      );
    case 'COMPLETED':
      return (
        <Note tone="success" title={booking.mobile ? 'Delivered' : 'Collected'}>
          <p>
            {booking.stationary?.checkedOutAt
              ? `You collected your produce ${formatDateTime(booking.stationary.checkedOutAt)}.`
              : 'This booking is complete.'}
          </p>
        </Note>
      );
    case 'CANCELLED':
      return (
        <Note tone="neutral" title="This booking is cancelled">
          <p>
            {`${booking.cancelReason ? `Reason: ${booking.cancelReason}.` : ''}${refunded}`.trim()}
          </p>
        </Note>
      );
    case 'REJECTED':
      return (
        <Note tone="danger" title="The owner could not take this trip">
          <p>
            {`${booking.cancelReason ? `Reason: ${booking.cancelReason}.` : ''}${refunded}`.trim()}
          </p>
        </Note>
      );
    case 'EXPIRED':
      return (
        <Note tone="neutral" title="This booking expired">
          <p>You did not pay within 15 minutes, so we gave the space back. No money was taken.</p>
          <Button asChild variant="secondary" className="mt-6 self-start">
            <Link to={paths.search}>Search again</Link>
          </Button>
        </Note>
      );
    default:
      return null;
  }
}

const noteTone = {
  warning: 'bg-warning-soft',
  info: 'bg-info-soft',
  success: 'bg-success-soft',
  danger: 'bg-danger-soft',
  neutral: 'bg-surface',
};

function Note({ tone, title, children }: { tone: keyof typeof noteTone; title: string; children: ReactNode }) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-17 p-17 text-16', noteTone[tone])}>
      <h2 className="text-16 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function CancelBooking({ booking }: { booking: Booking }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => unwrap(api.POST('/bookings/{id}/cancel', { params: { path: { id: booking.id } }, body: {} })),
    onSuccess: (b) => {
      queryClient.setQueryData(['booking', b.id], b);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      setOpen(false);
    },
  });
  const paid = booking.payment.status === 'HELD';
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="ghost" className="self-start text-danger-strong" onClick={() => setOpen(true)}>
        Cancel booking
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this booking?</DialogTitle>
          <DialogDescription>
            {paid
              ? `We refund the full ${formatMoney(booking.price.total)} to you. You cannot undo this.`
              : 'You have not paid, so you pay nothing. You cannot undo this.'}
          </DialogDescription>
        </DialogHeader>
        {cancel.isError && (
          <p role="alert" className="text-13 text-danger-strong">
            {cancel.error instanceof ApiError && cancel.error.status === 409
              ? 'This booking can no longer be cancelled.'
              : 'We could not cancel the booking. Check your internet connection and try again.'}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Keep booking</Button>
          </DialogClose>
          <Button variant="destructive" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            {cancel.isPending && <Spinner aria-hidden="true" />}
            Cancel booking
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
