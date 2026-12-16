import { OwnerPage } from './OwnerLayout';

/** Booking-code lookup is not yet supported by the current backend. */
export function CheckInPage() {
  return (
    <OwnerPage>
      <div className="flex flex-col gap-6">
        <h1 className="text-26 font-bold">Check in with a code</h1>
        <p className="text-16 text-muted-foreground">
          Booking-code lookup and check-in are not available in the current system yet.
          You can still review and manage bookings from your bookings page.
        </p>
      </div>
    </OwnerPage>
  );
}
