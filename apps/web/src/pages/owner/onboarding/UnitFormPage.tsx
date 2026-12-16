import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { SnowflakeIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { ownerPaths } from '@/lib/session';
import type { Money, UnitInput } from '@/lib/types';
import { LocationFields, locationErrors, locationFrom, toLocation } from './LocationFields';
import { OnboardingPage, useMe } from './OnboardingPage';

type FieldName = 'name' | 'address' | 'lga' | 'capacityKg' | 'price' | 'form';
type Errors = Partial<Record<FieldName, string>>;

const naira = (text: string) => Number(text.replace(/[,\s₦]/g, ''));
const kobo = (n: number): Money => ({ amount: Math.round(n * 100), currency: 'NGN' });

// Figma "Owner / 6 First unit" (step 4 of 4). Price preview: DD-026.
// Also used, without steps, for "Add another unit".
export function UnitFormPage({ mode }: { mode: 'onboarding' | 'new' }) {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profile = me.ownerProfile;

  const [name, setName] = useState('');
  const [location, setLocation] = useState(() => locationFrom(profile?.location));
  const [capacity, setCapacity] = useState('');
  const [price, setPrice] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  // An error goes away as soon as its field changes.
  const clear = (...fields: FieldName[]) =>
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !fields.includes(k as FieldName))));
  const kind = 'cold room';

  const create = useMutation({
    mutationFn: (body: UnitInput) => unwrap(api.POST('/owner/units', { body })),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['me'] }),
        queryClient.invalidateQueries({ queryKey: ['owner', 'units'] }),
      ]);
      navigate(ownerPaths.home);
    },
    onError: (error) =>
      setErrors(
        error instanceof ApiError && error.status === 422
          ? error.fieldErrors
          : { form: `We could not save your ${kind}. Check your internet connection and try again.` },
      ),
  });

  function submit() {
    const kg = naira(capacity);
    const loc = toLocation(location);
    const next: Errors = {
      name: name.trim().length < 2
        ? 'Enter a name farmers will see, like Cold Room A.'
        : undefined,
      capacityKg: !Number.isInteger(kg) || kg <= 0
        ? 'Enter a whole-number capacity in kg, like 5000.'
        : undefined,
    };

    Object.assign(next, locationErrors(location));
    if (!(naira(price) > 0)) {
      next.price = 'Enter your price per kg a day, like 20.';
    }

    setErrors(next);
    if (Object.values(next).some(Boolean) || !loc) return;

    const body: UnitInput = {
      type: 'STATIONARY',
      name: name.trim(),
      produceTypeIds: [],
      capacityKg: kg,
      draft: false,
      stationary: {
        location: loc,
        pricePerKgPerDay: kobo(naira(price)),
      },
    };

    create.mutate(body);
  }

  const preview =
    naira(price) > 0 &&
    `At ${formatMoney(kobo(naira(price)))}, 500 kg for 7 days costs a farmer ${formatMoney(kobo(500 * 7 * naira(price)))}.`;

  const busy = create.isPending;
  const field = (n: FieldName) => ({ 'data-invalid': !!errors[n] || undefined });
  const invalid = (n: FieldName) => !!errors[n] || undefined;
  const err = (n: FieldName) => <FieldError errors={[errors[n] ? { message: errors[n]! } : undefined]} />;

  return (
    <OnboardingPage
      step={mode === 'onboarding' ? 4 : undefined}
      back={ownerPaths.home}
      title={mode === 'onboarding' ? 'Add your first unit' : 'Add a unit'}
      intro={
        mode === 'onboarding'
          ? 'Add your first stationary cold room.'
          : 'Add another stationary cold room.'
      }
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      actions={
        <>
          {errors.form && (
            <p role="alert" className="text-13 text-danger-strong">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" disabled={busy}>
            {busy && <Spinner />}
            {busy ? 'Saving…' : 'Create cold room'}
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-2 text-14 text-muted-foreground">
        <SnowflakeIcon aria-hidden="true" />
        Stationary cold room
      </div>

      <div className="flex flex-col gap-17">
        <Field {...field('name')}>
          <FieldLabel htmlFor="unit-name">Unit name</FieldLabel>
          <Input id="unit-name" value={name} onChange={(e) => { setName(e.target.value); clear('name'); }} aria-invalid={invalid('name')} />
          {errors.name ? (
            err('name')
          ) : (
            <FieldDescription>Farmers see this name. For example: Cold Room A.</FieldDescription>
          )}
        </Field>

        <LocationFields
          idPrefix="unit"
          label="Address"
          value={location}
          onChange={(v) => {
            setLocation(v);
            clear('address', 'lga');
          }}
          errors={errors}
        />

        <div className="grid grid-cols-2 gap-10 *:min-w-0">
          <Field {...field('capacityKg')}>
            <FieldLabel htmlFor="unit-capacity">Space (kg)</FieldLabel>
            <Input
              id="unit-capacity"
              inputMode="numeric"
              placeholder="5000"
              value={capacity}
              onChange={(e) => { setCapacity(e.target.value); clear('capacityKg'); }}
              aria-invalid={invalid('capacityKg')}
            />
          </Field>
          <Field {...field('price')}>
            <FieldLabel htmlFor="unit-price">₦ per kg a day</FieldLabel>
            <Input
              id="unit-price"
              inputMode="decimal"
              placeholder="20"
              value={price}
              onChange={(e) => { setPrice(e.target.value); clear('price'); }}
              aria-invalid={invalid('price')}
            />
          </Field>
        </div>
        {(errors.capacityKg || errors.price) && (
          <FieldError className="-mt-10" errors={[{ message: (errors.capacityKg ?? errors.price)! }]} />
        )}

        {preview && <p className="text-13 text-muted-foreground">{preview}</p>}

      </div>
    </OnboardingPage>
  );
}
