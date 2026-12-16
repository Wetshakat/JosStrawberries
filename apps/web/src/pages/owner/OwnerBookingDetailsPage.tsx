import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, PhoneIcon } from 'lucide-react';
import { EnterOnChange } from '@/components/motion';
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
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatDateTime, formatDayRange, formatKg, formatMoney } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { ownerPaths } from '@/lib/session';
import { bookingStatusLook } from '@/lib/status';
import type { Booking } from '@/lib/types';
import { cn } from '@/lib/utils';
import { produceTypesQuery } from '../farmer/coldRoomSearch';
import { DetailRow, formatTime, useNow } from '../farmer/bookingShared';
import { ownerBookingQuery, ownerPayout } from './ownerShared';

// One booking on the owner's unit, with the next thing to do (PRD O5, O6, O7).
export function OwnerBookingDetailsPage() {
  const { id = '' } = useParams();
  const booking = useQuery(ownerBookingQuery(id));

  if (booking.isPending) {
    return (
      <main aria-busy="true" aria-label="Loading booking" className="mx-auto flex max-w-[560px] flex-col gap-17 p-17">
        <Skeleton className="size-44 rounded-full" />
        <Skeleton className="h-32 w-2/3 rounded-6" />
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
          {gone ? 'It may be on another owner’s unit.' : 'Check your internet connection and try again.'}
        </p>
        <div className="flex gap-10">
          {!gone && <Button onClick={() => booking.refetch()}>Try again</Button>}
          <Button asChild variant="secondary">
            <Link to={ownerPaths.bookings}>All bookings</Link>
          </Button>
        </div>
      </main>
    );
  }
  return <Details booking={booking.data} />;
}

function Details({ booking: b }: { booking: Booking }) {
  const produceTypes = useQuery(produceTypesQuery());
  const produce = produceTypes.data?.data.find((p) => p.id === b.produceTypeId)?.name ?? b.produceTypeId;
  const commission = b.price.commission;
  const rate = commission && b.price.total.amount ? Math.round((commission.amount / b.price.total.amount) * 100) : null;

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-27 px-17 pt-17 pb-116">
      <Button asChild variant="secondary" size="icon" className="rounded-full">
        <Link to={ownerPaths.bookings} aria-label="Back to bookings">
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
      </Button>

      <div className="flex flex-col items-start gap-6">
        <h1 className="text-26 font-bold">{b.farmer.fullName}</h1>
        <p className="text-16 text-muted-foreground">
          {b.unit.name} · {b.code}
        </p>
        <StatusBadge look={bookingStatusLook(b.status, b.type, 'owner')} className="mt-4" />
      </div>

      {/* When an action moves the booking on, the new note rises in. */}
      <EnterOnChange changeKey={stepKey(b)} className="empty:hidden">
        <NextStep booking={b} />
      </EnterOnChange>

      <Section title="Farmer">
        <div className="flex items-center justify-between gap-10">
          <div className="flex flex-col">
            <p className="text-16 font-medium">{b.farmer.fullName}</p>
            <p className="text-16 text-muted-foreground">{b.farmer.phone ? formatPhone(b.farmer.phone) : '—'}</p>
          </div>
          {b.farmer.phone && (
          <Button asChild variant="outline">
            <a href={`tel:${b.farmer.phone}`}>
              <PhoneIcon aria-hidden="true" />
              Call
            </a>
          </Button>
          )}
        </div>
      </Section>

      <Section title="Booking">
        <dl className="flex flex-col gap-10">
          <DetailRow label="Unit">{b.unit.name}</DetailRow>
          <DetailRow label="Produce">{produce}</DetailRow>
          <DetailRow label="Amount">{formatKg(b.quantityKg)}</DetailRow>
          {b.stationary && (
            <DetailRow label="Dates">
              {formatDayRange(b.stationary.startDate, b.stationary.endDate).replace('–', ' to ')} · {b.stationary.days}{' '}
              {b.stationary.days === 1 ? 'day' : 'days'}
            </DetailRow>
          )}
          {b.stationary?.checkedInAt && <DetailRow label="Checked in">{formatDateTime(b.stationary.checkedInAt)}</DetailRow>}
          {b.stationary?.checkedOutAt && <DetailRow label="Checked out">{formatDateTime(b.stationary.checkedOutAt)}</DetailRow>}
          {b.mobile && (
            <>
              <DetailRow label="Pickup">{b.mobile.pickup.address}</DetailRow>
              <DetailRow label="Drop-off">{b.mobile.dropoff.address}</DetailRow>
              <DetailRow label="Pickup time">{formatDateTime(b.mobile.pickupAt)}</DetailRow>
              <DetailRow label="Distance">{Math.round(b.mobile.distanceKm)} km</DetailRow>
            </>
          )}
          <DetailRow label="Booking code">{b.code}</DetailRow>
        </dl>
      </Section>

      <Section title="Money">
        <dl className="flex flex-col gap-10">
          <DetailRow label="Farmer pays">{formatMoney(b.price.total)}</DetailRow>
          {commission && (
            <DetailRow label={rate !== null ? `Commission (${rate}%)` : 'Commission'}>−{formatMoney(commission)}</DetailRow>
          )}
          <Separator />
          <DetailRow label="You get" strong>
            {formatMoney(ownerPayout(b))}
          </DetailRow>
          <DetailRow label="Payment">{paymentWords(b)}</DetailRow>
        </dl>
      </Section>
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

function paymentWords(b: Booking) {
  switch (b.payment.status) {
    case 'UNPAID':
      return 'Not paid yet';
    case 'HELD':
      return 'Paid. We hold it until the booking completes.';
    case 'RELEASED':
      return 'Your payout has started';
    case 'REFUNDED':
      return 'Refunded to the farmer';
    case 'FAILED':
      return 'Payment failed';
  }
}

/** Saves a booking action and updates every owner screen that shows it. */
function useBookingAction<T>(fn: (arg: T) => Promise<Booking>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (b) => {
      queryClient.setQueryData(['owner', 'booking', b.id], b);
      queryClient.invalidateQueries({ queryKey: ['owner', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['owner', 'earnings'] });
    },
  });
}

/** The API's own message for a 409 (it says why), or a network message. */
const actionError = (error: unknown) =>
  error instanceof ApiError && error.status === 409
    ? error.message
    : 'We could not save this. Check your internet connection and try again.';

const noteTone = {
  warning: 'bg-warning-soft',
  info: 'bg-info-soft',
  success: 'bg-success-soft',
  neutral: 'bg-surface',
};

function Note({ tone, title, children }: { tone: keyof typeof noteTone; title: string; children?: ReactNode }) {
  return (
    <section className={cn('flex flex-col gap-6 rounded-17 p-17 text-16', noteTone[tone])}>
      <h2 className="text-16 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Which note NextStep shows. A trip keeps one note while its stages move on. */
const stepKey = (b: Booking) => (b.mobile && ['CONFIRMED', 'IN_PROGRESS'].includes(b.status) ? 'trip' : b.status);

function NextStep({ booking: b }: { booking: Booking }) {
  useNow();
  switch (b.status) {
    case 'AWAITING_OWNER':
      return <TripRequest booking={b} />;
    case 'PENDING_PAYMENT':
      return (
        <Note tone="neutral" title="Waiting for the farmer to pay">
          <p>{b.expiresAt ? `We hold the space until ${formatTime(b.expiresAt)}.` : 'We hold the space while they pay.'}</p>
        </Note>
      );
    case 'CONFIRMED':
      return (
        <Note tone="info" title="Booking confirmed">
          <p>Booking-code check-in is not available yet. Please coordinate collection with the farmer.</p>
        </Note>
      );
    case 'IN_PROGRESS':
      return (
        <Note tone="info" title="Booking in progress">
          <p>Check-out and trip-stage updates are not available yet in the current system.</p>
        </Note>
      );
    case 'COMPLETED':
      return (
        <Note tone="success" title={b.mobile ? 'Trip complete' : 'Produce collected'}>
          <p>The booking is marked as completed. Payout records are not available yet.</p>
        </Note>
      );
    case 'CANCELLED':
      return (
        <Note tone="neutral" title="The farmer cancelled this booking">
          <p>
            {b.cancelReason ? `Reason: ${b.cancelReason}. ` : ''}
            {b.payment.status === 'REFUNDED' ? 'They got a full refund.' : 'They had not paid.'}
          </p>
        </Note>
      );
    case 'REJECTED':
      return (
        <Note tone="neutral" title="You declined this trip">
          <p>{b.cancelReason ? `Reason: ${b.cancelReason}. ` : ''}The farmer got a full refund.</p>
        </Note>
      );
    case 'EXPIRED':
      return (
        <Note tone="neutral" title="This booking expired">
          <p>
            {b.payment.status === 'REFUNDED'
              ? 'Nobody answered the request in time, so the farmer got a full refund.'
              : 'The farmer did not pay in time, so the space is free again.'}
          </p>
        </Note>
      );
    default:
      return null;
  }
}

function TripRequest({ booking: b }: { booking: Booking }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const accept = useBookingAction(() =>
    unwrap(api.POST('/owner/bookings/{id}/accept', { params: { path: { id: b.id } } })),
  );
  const reject = useBookingAction((why: string) =>
    unwrap(api.POST('/owner/bookings/{id}/reject', { params: { path: { id: b.id } }, body: { reason: why } })),
  );
  const busy = accept.isPending || reject.isPending;

  const submitReject = () => {
    if (!reason.trim()) return setReasonError('Tell the farmer why, like "The van is booked that day".');
    reject.mutate(reason.trim(), { onSuccess: () => setOpen(false) });
  };

  return (
    <Note tone="warning" title="New trip request">
      <p>
        {b.expiresAt
          ? `Answer by ${formatTime(b.expiresAt)}. If you do not, the request expires and the farmer gets a refund.`
          : 'Accept or decline this trip.'}
      </p>
      {accept.isError && (
        <p role="alert" className="text-danger-strong">
          {actionError(accept.error)}
        </p>
      )}
      <div className="mt-6 grid grid-cols-2 gap-10">
        <Button size="lg" variant="secondary" disabled={busy} onClick={() => setOpen(true)}>
          Decline
        </Button>
        <Button size="lg" disabled={busy} onClick={() => accept.mutate(undefined)}>
          {accept.isPending && <Spinner aria-hidden="true" />}
          Accept trip
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Decline this trip?</DialogTitle>
            <DialogDescription>
              {b.farmer.fullName} gets a full refund of {formatMoney(b.price.total)}. You cannot undo this.
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!reasonError || undefined}>
            <FieldLabel htmlFor="reject-reason">Reason</FieldLabel>
            <Textarea
              id="reject-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError('');
              }}
              aria-invalid={!!reasonError || undefined}
              rows={3}
            />
            <FieldDescription>The farmer sees this.</FieldDescription>
            <FieldError errors={[reasonError ? { message: reasonError } : undefined]} />
          </Field>
          {reject.isError && (
            <p role="alert" className="text-13 text-danger-strong">
              {actionError(reject.error)}
            </p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Keep request</Button>
            </DialogClose>
            <Button variant="destructive" disabled={reject.isPending} onClick={submitReject}>
              {reject.isPending && <Spinner aria-hidden="true" />}
              Decline trip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Note>
  );
}
