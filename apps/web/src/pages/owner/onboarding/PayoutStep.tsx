import { Navigate } from 'react-router';
import { ownerPaths } from '@/lib/session';

// Payout setup is unavailable until the backend provides the required endpoints.
export function PayoutStep() {
  return <Navigate to={ownerPaths.home} replace />;
}
