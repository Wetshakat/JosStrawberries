import { WalletIcon } from 'lucide-react';
import { OwnerPage } from './OwnerLayout';

export function EarningsPage() {
  return (
    <OwnerPage>
      <h1 className="text-26 font-bold">Earnings</h1>

      <div className="flex flex-col items-center gap-10 rounded-17 bg-surface px-17 py-27 text-center">
        <span className="flex size-72 items-center justify-center rounded-full bg-surface-high">
          <WalletIcon aria-hidden="true" className="size-27 text-muted-foreground" />
        </span>
        <p className="text-20 font-semibold">Earnings are not available yet</p>
        <p className="text-16 text-muted-foreground">
          The current backend does not yet provide earnings or payout records.
        </p>
      </div>
    </OwnerPage>
  );
}
