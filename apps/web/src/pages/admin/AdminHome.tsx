import { useState } from 'react';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { toast } from 'sonner';
import {
  getAdminDashboard,
  getAdminUsers,
  approveMerchant,
  approveTransporter,
  setUserStatus,
  getAdminActivityLogs,
  type AdminUser,
} from '@/lib/backend';

function dashboardQuery() {
  return queryOptions({ queryKey: ['admin', 'dashboard'], queryFn: getAdminDashboard });
}
function usersQuery() {
  return queryOptions({ queryKey: ['admin', 'users'], queryFn: getAdminUsers });
}
function logsQuery() {
  return queryOptions({ queryKey: ['admin', 'logs'], queryFn: getAdminActivityLogs });
}

type Tab = 'overview' | 'users' | 'logs';

export function AdminHome() {
  const [tab, setTab] = useState<Tab>('overview');

  return (
    <section className="flex flex-col gap-17">
      <h1 className="text-20 font-semibold">Admin Dashboard</h1>

      <nav className="flex gap-10 border-b border-border pb-10">
        {(['overview', 'users', 'logs'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`min-h-44 px-10 text-16 font-medium capitalize ${tab === t ? 'border-b-2 border-primary text-foreground' : 'text-muted-foreground'}`}
          >
            {t}
          </button>
        ))}
      </nav>

      {tab === 'overview' && <OverviewTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'logs' && <LogsTab />}
    </section>
  );
}

// ---------------------------------------------------------------- Overview

function OverviewTab() {
  const dash = useQuery(dashboardQuery());

  if (dash.isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (dash.isError) return <ErrorMsg onRetry={() => dash.refetch()} />;

  const d = dash.data;
  const customerCount = d.users.byRole.find((r) => r.role === 'CUSTOMER')?._count._all ?? 0;
  const merchantCount = d.users.byRole.find((r) => r.role === 'MERCHANT')?._count._all ?? 0;
  const transporterCount = d.users.byRole.find((r) => r.role === 'TRANSPORTER')?._count._all ?? 0;
  const confirmedBookings = d.bookings.find((b) => b.status === 'APPROVED')?._count._all ?? 0;
  const activeBookings = d.bookings.find((b) => b.status === 'ACTIVE')?._count._all ?? 0;

  return (
    <div className="flex flex-col gap-17">
      <dl className="grid grid-cols-2 gap-10 text-13">
        <StatCard label="Total users" value={d.users.total} />
        <StatCard label="Customers" value={customerCount} />
        <StatCard label="Merchants" value={merchantCount} />
        <StatCard label="Transporters" value={transporterCount} />
        <StatCard label="Cold rooms" value={d.coldRooms.total} />
        <StatCard label="Active cold rooms" value={d.coldRooms.active} />
        <StatCard label="Pending merchant approvals" value={d.approvals.pendingMerchants} />
        <StatCard label="Pending transporter approvals" value={d.approvals.pendingTransporters} />
        <StatCard label="Confirmed bookings" value={confirmedBookings} />
        <StatCard label="Active bookings" value={activeBookings} />
      </dl>

      {(d.approvals.pendingMerchants > 0 || d.approvals.pendingTransporters > 0) && (
        <p className="rounded-17 bg-warning-soft p-17 text-16 font-medium">
          ⚠ {d.approvals.pendingMerchants + d.approvals.pendingTransporters} approval(s) waiting. Go to the Users tab to review them.
        </p>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-17 bg-surface p-17">
      <dt className="text-13 text-muted-foreground">{label}</dt>
      <dd className="text-20 font-bold">{value}</dd>
    </div>
  );
}

// ---------------------------------------------------------------- Users

function UsersTab() {
  const qc = useQueryClient();
  const users = useQuery(usersQuery());

  if (users.isPending) return <p className="text-muted-foreground">Loading users…</p>;
  if (users.isError) return <ErrorMsg onRetry={() => users.refetch()} />;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  return (
    <div className="flex flex-col gap-10">
      <p className="text-13 text-muted-foreground">{users.data.length} users</p>
      {users.data.map((u) => (
        <UserRow key={u.id} user={u} onChanged={refresh} />
      ))}
    </div>
  );
}

function UserRow({ user, onChanged }: { user: AdminUser; onChanged: () => void }) {
  const approveMerchantMut = useMutation({
    mutationFn: (id: string) => approveMerchant(id),
    onSuccess: () => { toast.success('Merchant approved'); onChanged(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const approveTransporterMut = useMutation({
    mutationFn: (id: string) => approveTransporter(id),
    onSuccess: () => { toast.success('Transporter approved'); onChanged(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const toggleStatus = useMutation({
    mutationFn: () => setUserStatus(user.id, !user.isActive),
    onSuccess: () => { toast.success(`User ${user.isActive ? 'deactivated' : 'activated'}`); onChanged(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const isPending = approveMerchantMut.isPending || approveTransporterMut.isPending || toggleStatus.isPending;

  return (
    <div className="flex flex-col gap-6 rounded-17 bg-surface p-17">
      <div className="flex items-start justify-between gap-10">
        <div>
          <p className="text-16 font-semibold">{user.fullName}</p>
          <p className="text-13 text-muted-foreground">
            {user.role} · {user.email ?? user.phone ?? '—'}
          </p>
          <p className={`text-13 ${user.isActive ? 'text-success-strong' : 'text-danger-strong'}`}>
            {user.isActive ? 'Active' : 'Inactive'}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          disabled={isPending}
          onClick={() => toggleStatus.mutate()}
        >
          {toggleStatus.isPending && <Spinner />}
          {user.isActive ? 'Deactivate' : 'Activate'}
        </Button>
      </div>

      {user.merchantProfile && !user.merchantProfile.isApproved && (
        <div className="flex items-center justify-between gap-10 rounded-10 bg-warning-soft p-10">
          <div>
            <p className="text-13 font-medium">Merchant pending approval</p>
            <p className="text-13 text-muted-foreground">{user.merchantProfile.businessName}</p>
          </div>
          <Button
            size="sm"
            disabled={isPending}
            onClick={() => approveMerchantMut.mutate(user.merchantProfile!.id)}
          >
            {approveMerchantMut.isPending && <Spinner />}
            Approve
          </Button>
        </div>
      )}

      {user.transporterProfile && !user.transporterProfile.isApproved && (
        <div className="flex items-center justify-between gap-10 rounded-10 bg-warning-soft p-10">
          <div>
            <p className="text-13 font-medium">Transporter pending approval</p>
            <p className="text-13 text-muted-foreground">{user.transporterProfile.businessName ?? 'No business name'}</p>
          </div>
          <Button
            size="sm"
            disabled={isPending}
            onClick={() => approveTransporterMut.mutate(user.transporterProfile!.id)}
          >
            {approveTransporterMut.isPending && <Spinner />}
            Approve
          </Button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Logs

function LogsTab() {
  const logs = useQuery(logsQuery());

  if (logs.isPending) return <p className="text-muted-foreground">Loading logs…</p>;
  if (logs.isError) return <ErrorMsg onRetry={() => logs.refetch()} />;

  return (
    <div className="flex flex-col gap-6">
      {logs.data.length === 0 ? (
        <p className="text-muted-foreground">No activity logs yet.</p>
      ) : (
        logs.data.map((log) => (
          <div key={log.id} className="flex flex-col gap-2 rounded-17 bg-surface p-17">
            <div className="flex items-center justify-between">
              <p className="text-13 font-semibold">{log.action}</p>
              <p className="text-13 text-muted-foreground">{new Date(log.createdAt).toLocaleString('en-NG')}</p>
            </div>
            <p className="text-13 text-muted-foreground">{log.details}</p>
            {log.admin && <p className="text-13">By: {log.admin.fullName}</p>}
          </div>
        ))
      )}
    </div>
  );
}

function ErrorMsg({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-10">
      <p className="text-16">Could not load data. Check your connection and try again.</p>
      <Button variant="secondary" onClick={onRetry}>Try again</Button>
    </div>
  );
}
