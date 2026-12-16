import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryOptions } from '@tanstack/react-query';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { toast } from 'sonner';
import {
  getTransporterVehicles,
  getTransporterRequests,
  registerVehicle,
  setVehicleAvailability,
  acceptTransportRequest,
  type BackendVehicle,
  type BackendTransportRequest,
} from '@/lib/backend';

function vehiclesQuery() {
  return queryOptions({
    queryKey: ['transporter', 'vehicles'],
    queryFn: getTransporterVehicles,
  });
}

function requestsQuery() {
  return queryOptions({
    queryKey: ['transporter', 'requests'],
    queryFn: getTransporterRequests,
  });
}

export function TransporterHome() {
  const qc = useQueryClient();
  const vehicles = useQuery(vehiclesQuery());
  const requests = useQuery(requestsQuery());

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-27 px-17 pt-27 pb-44">
      <h1 className="text-26 font-bold">Transporter Dashboard</h1>

      <VehiclesSection
        vehicles={vehicles.data ?? []}
        isPending={vehicles.isPending}
        onRegistered={() => qc.invalidateQueries({ queryKey: ['transporter', 'vehicles'] })}
        onAvailabilityChange={() => qc.invalidateQueries({ queryKey: ['transporter', 'vehicles'] })}
      />

      <RequestsSection
        requests={requests.data ?? []}
        vehicles={vehicles.data ?? []}
        isPending={requests.isPending}
        onAccepted={() => {
          qc.invalidateQueries({ queryKey: ['transporter', 'requests'] });
          qc.invalidateQueries({ queryKey: ['transporter', 'vehicles'] });
        }}
      />
    </main>
  );
}

// ---------------------------------------------------------------- Vehicles

function VehiclesSection({
  vehicles,
  isPending,
  onRegistered,
  onAvailabilityChange,
}: {
  vehicles: BackendVehicle[];
  isPending: boolean;
  onRegistered: () => void;
  onAvailabilityChange: () => void;
}) {
  const [showForm, setShowForm] = useState(false);

  return (
    <section className="flex flex-col gap-10">
      <div className="flex items-center justify-between">
        <h2 className="text-20 font-semibold">Your vehicles</h2>
        <Button size="sm" variant="secondary" onClick={() => setShowForm((v) => !v)}>
          <PlusIcon className="size-16" aria-hidden="true" />
          Register vehicle
        </Button>
      </div>

      {showForm && (
        <RegisterVehicleForm
          onDone={() => {
            setShowForm(false);
            onRegistered();
          }}
        />
      )}

      {isPending ? (
        <p className="text-16 text-muted-foreground">Loading vehicles…</p>
      ) : vehicles.length === 0 ? (
        <div className="rounded-17 bg-surface p-17">
          <p className="text-16 text-muted-foreground">No vehicles registered yet. Register one above.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-10">
          {vehicles.map((v) => (
            <VehicleCard key={v.id} vehicle={v} onAvailabilityChange={onAvailabilityChange} />
          ))}
        </ul>
      )}
    </section>
  );
}

function VehicleCard({
  vehicle,
  onAvailabilityChange,
}: {
  vehicle: BackendVehicle;
  onAvailabilityChange: () => void;
}) {
  const toggle = useMutation({
    mutationFn: () => setVehicleAvailability(vehicle.id, !vehicle.isAvailable),
    onSuccess: () => {
      toast.success(`Vehicle marked as ${!vehicle.isAvailable ? 'available' : 'unavailable'}`);
      onAvailabilityChange();
    },
    onError: () => toast.error('Could not update availability'),
  });

  return (
    <li className="flex items-center justify-between gap-17 rounded-17 bg-surface p-17">
      <div className="flex flex-col gap-2">
        <p className="text-16 font-semibold">{vehicle.vehicleNumber}</p>
        <p className="text-13 text-muted-foreground">
          {vehicle.vehicleType} · {vehicle.capacityKg} kg
          {vehicle.isRefrigerated ? ' · Refrigerated' : ''}
        </p>
        <p className={`text-13 font-medium ${vehicle.isAvailable ? 'text-success-strong' : 'text-muted-foreground'}`}>
          {vehicle.isAvailable ? 'Available' : 'Unavailable'}
        </p>
      </div>
      <Button
        variant="secondary"
        size="sm"
        disabled={toggle.isPending}
        onClick={() => toggle.mutate()}
      >
        {toggle.isPending && <Spinner />}
        {vehicle.isAvailable ? 'Mark unavailable' : 'Mark available'}
      </Button>
    </li>
  );
}

function RegisterVehicleForm({ onDone }: { onDone: () => void }) {
  type Errors = Partial<Record<'vehicleNumber' | 'vehicleType' | 'capacityKg' | 'form', string>>;
  const [errors, setErrors] = useState<Errors>({});

  const reg = useMutation({
    mutationFn: (input: { vehicleNumber: string; vehicleType: string; capacityKg: number }) =>
      registerVehicle({ ...input, isRefrigerated: true }),
    onSuccess: () => {
      toast.success('Vehicle registered');
      onDone();
    },
    onError: (e: Error) => setErrors({ form: e.message }),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const vehicleNumber = String(form.get('vehicleNumber') ?? '').trim();
    const vehicleType = String(form.get('vehicleType') ?? '').trim();
    const capacityKg = Number(form.get('capacityKg') ?? 0);
    const next: Errors = {};
    if (vehicleNumber.length < 2) next.vehicleNumber = 'Enter the vehicle plate/number.';
    if (vehicleType.length < 2) next.vehicleType = 'Enter the vehicle type (e.g. Reefer van).';
    if (!Number.isInteger(capacityKg) || capacityKg <= 0) next.capacityKg = 'Enter a positive whole-number capacity in kg.';
    setErrors(next);
    if (Object.keys(next).length === 0) reg.mutate({ vehicleNumber, vehicleType, capacityKg });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-10 rounded-17 bg-surface p-17">
      <Field data-invalid={!!errors.vehicleNumber || undefined}>
        <FieldLabel htmlFor="v-number">Vehicle number / plate</FieldLabel>
        <Input id="v-number" name="vehicleNumber" aria-invalid={!!errors.vehicleNumber || undefined} />
        <FieldError errors={[errors.vehicleNumber ? { message: errors.vehicleNumber } : undefined]} />
      </Field>
      <Field data-invalid={!!errors.vehicleType || undefined}>
        <FieldLabel htmlFor="v-type">Vehicle type</FieldLabel>
        <Input id="v-type" name="vehicleType" placeholder="e.g. Reefer van" aria-invalid={!!errors.vehicleType || undefined} />
        <FieldError errors={[errors.vehicleType ? { message: errors.vehicleType } : undefined]} />
      </Field>
      <Field data-invalid={!!errors.capacityKg || undefined}>
        <FieldLabel htmlFor="v-capacity">Capacity (kg)</FieldLabel>
        <Input id="v-capacity" name="capacityKg" inputMode="numeric" aria-invalid={!!errors.capacityKg || undefined} />
        <FieldError errors={[errors.capacityKg ? { message: errors.capacityKg } : undefined]} />
      </Field>
      {errors.form && <p role="alert" className="text-13 text-danger-strong">{errors.form}</p>}
      <Button type="submit" disabled={reg.isPending}>
        {reg.isPending && <Spinner />}
        Register vehicle
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------- Requests

function RequestsSection({
  requests,
  vehicles,
  isPending,
  onAccepted,
}: {
  requests: BackendTransportRequest[];
  vehicles: BackendVehicle[];
  isPending: boolean;
  onAccepted: () => void;
}) {
  return (
    <section className="flex flex-col gap-10">
      <h2 className="text-20 font-semibold">Pending transport requests</h2>
      {isPending ? (
        <p className="text-16 text-muted-foreground">Loading requests…</p>
      ) : requests.length === 0 ? (
        <div className="rounded-17 bg-surface p-17">
          <p className="text-16 text-muted-foreground">No pending requests right now. Check back later.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-10">
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} vehicles={vehicles} onAccepted={onAccepted} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RequestCard({
  request,
  vehicles,
  onAccepted,
}: {
  request: BackendTransportRequest;
  vehicles: BackendVehicle[];
  onAccepted: () => void;
}) {
  const suitableVehicles = vehicles.filter(
    (v) => v.isAvailable && v.isRefrigerated && v.capacityKg >= request.quantityKg,
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState('');

  useEffect(() => {
    if (!suitableVehicles.some((v) => v.id === selectedVehicleId)) {
      setSelectedVehicleId(suitableVehicles[0]?.id ?? '');
    }
  }, [vehicles, request.quantityKg, selectedVehicleId]);

  const accept = useMutation({
    mutationFn: () => acceptTransportRequest(request.id, selectedVehicleId),
    onSuccess: () => {
      toast.success('Request accepted');
      onAccepted();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <li className="flex flex-col gap-10 rounded-17 bg-surface p-17">
      <div className="flex flex-col gap-2">
        <p className="text-16 font-semibold">{request.pickupLocation} → {request.deliveryLocation}</p>
        <p className="text-13 text-muted-foreground">
          {request.quantityKg} kg · Pickup: {new Date(request.pickupDate).toLocaleDateString('en-NG')}
        </p>
      </div>
      {suitableVehicles.length === 0 ? (
        <p className="text-13 text-warning-strong">
          No suitable available refrigerated vehicle has enough capacity for this request.
        </p>
      ) : (
        <div className="flex items-center gap-10">
          <select
            className="flex-1 rounded-10 border border-border bg-field px-10 py-8 text-16"
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
          >
            {suitableVehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.vehicleNumber} ({v.vehicleType}, {v.capacityKg} kg)
              </option>
            ))}
          </select>
          <Button disabled={accept.isPending || !selectedVehicleId} onClick={() => accept.mutate()}>
            {accept.isPending && <Spinner />}
            Accept
          </Button>
        </div>
      )}
    </li>
  );
}
