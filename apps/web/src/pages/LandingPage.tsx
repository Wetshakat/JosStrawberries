import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRightIcon,
  CircleCheckIcon,
  ScaleIcon,
  SearchIcon,
  ShieldCheckIcon,
  SnowflakeIcon,
  ThermometerIcon,
  TruckIcon,
} from 'lucide-react';
import { api, unwrap } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Wordmark } from '@/components/Wordmark';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import heroLg from '@/assets/landing/hero-960.webp';
import heroSm from '@/assets/landing/hero-480.webp';
import coldRoomLg from '@/assets/landing/cold-room-960.webp';
import coldRoomSm from '@/assets/landing/cold-room-480.webp';
import vehicleLg from '@/assets/landing/vehicle-960.webp';
import vehicleSm from '@/assets/landing/vehicle-480.webp';

// Landing page. Design: Figma "Landing page" (phone 360, desktop 1440).
// Photos are AI placeholders until real photos of Jos exist (DD-017).

// Routes the landing page links to. Sign-up and log-in are not built yet.
const to = {
  farmerSearch: '/farmer',
  ownerSignUp: '/owner/sign-up',
  logIn: '/login',
};

type UnitType = 'STATIONARY' | 'MOBILE';

export function LandingPage() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Problem />
        <TwoKinds />
        <HowItWorks />
        <ExampleResult />
        <OwnerBand />
        <Waitlist />
      </main>
      <Footer />
    </>
  );
}

// ---------------------------------------------------------------- Layout

function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-[1208px] px-17 lg:px-44', className)}>{children}</div>;
}

function SectionTitle({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <h2 id={id} className={cn('text-26 font-bold lg:text-42', className)}>
      {children}
    </h2>
  );
}

function Photo({ sm, lg, alt, className, priority = false }: { sm: string; lg: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <img
      src={lg}
      srcSet={`${sm} 480w, ${lg} 960w`}
      sizes="(min-width: 1024px) 600px, 100vw"
      width={960}
      height={720}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      className={cn('w-full object-cover', className)}
    />
  );
}

/** A text link with a 44px tap area. */
function TextLink({ to: href, className, children }: { to: string; className?: string; children: ReactNode }) {
  return (
    <Link
      to={href}
      className={cn(
        'inline-flex min-h-44 items-center gap-4 font-semibold text-primary-strong underline underline-offset-4 hover:text-primary',
        className,
      )}
    >
      {children}
    </Link>
  );
}

// ---------------------------------------------------------------- Header

function Header() {
  return (
    <header>
      <Container className="flex h-72 items-center justify-between gap-17">
        <Link to="/" aria-label="Jos Strawberries and Greens, home" className="inline-flex min-h-44 items-center">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-6">
          <a href="#how-it-works" className="hidden min-h-44 items-center px-10 text-13 font-medium hover:text-primary-strong lg:inline-flex">
            How it works
          </a>
          <Link to={to.ownerSignUp} className="hidden min-h-44 items-center px-10 text-13 font-medium hover:text-primary-strong lg:inline-flex">
            List your unit
          </Link>
          <Button asChild variant="outline" size="sm" className="h-44 lg:h-32">
            <Link to={to.logIn}>Log in</Link>
          </Button>
        </nav>
      </Container>
    </header>
  );
}

// ---------------------------------------------------------------- Hero

function Hero() {
  return (
    <section aria-labelledby="hero-title">
      <Container className="grid gap-27 pt-17 pb-72 lg:grid-cols-2 lg:items-center lg:gap-72 lg:pt-27">
        <div className="flex flex-col gap-27">
          <div className="flex flex-col gap-17">
            <h1 id="hero-title" className="text-42 font-bold lg:text-53">
              Keep your harvest fresh until it sells
            </h1>
            <p className="text-16 text-muted-foreground lg:text-20">
              Book a cold room near your farm, or a refrigerated vehicle to carry your produce to market. See the full
              price before you pay.
            </p>
          </div>
          <SearchCard />
          <p className="text-13 text-muted-foreground">
            Own a cold room or a vehicle? <TextLink to={to.ownerSignUp}>List your unit</TextLink>
          </p>
        </div>
        <Photo
          sm={heroSm}
          lg={heroLg}
          priority
          alt="A farmer smiling in her field, holding a crate of fresh tomatoes and strawberries"
          className="aspect-[4/3] rounded-17 lg:aspect-[16/17] lg:rounded-27"
        />
      </Container>
      <TrustRow />
    </section>
  );
}

function SearchCard() {
  const navigate = useNavigate();
  const [unitType, setUnitType] = useState<UnitType>('STATIONARY');
  const produce = useQuery({
    queryKey: ['produce-types'],
    queryFn: () => unwrap(api.GET('/produce-types')),
    staleTime: Infinity,
  });
  const isVehicle = unitType === 'MOBILE';

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams({ type: unitType });
    for (const key of ['place', 'produce', 'kg']) {
      const value = String(form.get(key) ?? '').trim();
      if (value) params.set(key, value);
    }
    navigate(`${to.farmerSearch}?${params}`);
  }

  return (
    <form onSubmit={onSubmit} aria-label="Find cold storage" className="flex flex-col gap-17 rounded-17 bg-surface p-17">
      <ToggleGroup
        type="single"
        variant="segment"
        value={unitType}
        onValueChange={(v) => v && setUnitType(v as UnitType)}
        aria-label="What do you need?"
      >
        <ToggleGroupItem value="STATIONARY">
          <SnowflakeIcon aria-hidden="true" /> Cold room
        </ToggleGroupItem>
        <ToggleGroupItem value="MOBILE">
          <TruckIcon aria-hidden="true" /> Vehicle
        </ToggleGroupItem>
      </ToggleGroup>

      <div className="grid gap-17 lg:grid-cols-[1fr_150px_116px] lg:gap-10">
        <Field>
          <FieldLabel htmlFor="hero-place">{isVehicle ? 'Pickup place' : 'Where is your produce?'}</FieldLabel>
          <Input id="hero-place" name="place" placeholder="e.g. Bukuru, Jos South" autoComplete="address-level2" />
        </Field>
        <div className="grid grid-cols-2 gap-10 lg:contents">
          <Field>
            <FieldLabel htmlFor="hero-produce">Produce</FieldLabel>
            <NativeSelect id="hero-produce" name="produce" defaultValue="tomato">
              {produce.data ? (
                produce.data.data.map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.name}
                  </NativeSelectOption>
                ))
              ) : (
                <NativeSelectOption value="tomato">Tomato</NativeSelectOption>
              )}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="hero-kg">Amount (kg)</FieldLabel>
            <Input id="hero-kg" name="kg" inputMode="numeric" pattern="[0-9]*" defaultValue="500" />
          </Field>
        </div>
      </div>

      <Button type="submit" size="lg">
        <SearchIcon aria-hidden="true" />
        {isVehicle ? 'Find a vehicle' : 'Find cold storage'}
      </Button>
    </form>
  );
}

const trust = [
  { icon: ShieldCheckIcon, title: 'Safe payment', body: 'We hold your money until the job is done.' },
  { icon: ThermometerIcon, title: 'Live temperature', body: 'Sensors in each unit send readings you can check any time.' },
  { icon: ScaleIcon, title: 'Clear prices', body: 'See the total price before you book. No surprises.' },
];

function TrustRow() {
  return (
    <Container className="pb-72">
      <ul className="grid gap-27 lg:grid-cols-3">
        {trust.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-17">
            <span className="flex size-44 shrink-0 items-center justify-center rounded-full bg-primary-soft">
              <Icon aria-hidden="true" className="size-20 text-brand-500" />
            </span>
            <div>
              <p className="text-16 font-semibold">{title}</p>
              <p className="text-13 text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  );
}

// ---------------------------------------------------------------- Problem

function Problem() {
  return (
    <section aria-labelledby="problem-title" className="bg-surface">
      <Container className="grid gap-17 py-72 lg:grid-cols-2 lg:gap-72 lg:py-116">
        <SectionTitle id="problem-title" className="lg:text-33">
          Fresh produce doesn’t wait
        </SectionTitle>
        <div className="flex flex-col gap-17 text-16 lg:text-20">
          <p className="text-muted-foreground">
            Tomatoes, strawberries and leafy greens can spoil within days of harvest. Cold rooms and refrigerated
            vehicles exist, but they are hard to find, and their prices are rarely clear.
          </p>
          <p className="font-semibold">We bring them together in one place, with the price up front.</p>
        </div>
      </Container>
    </section>
  );
}

// ---------------------------------------------------------------- Two kinds of storage

const kinds = [
  {
    icon: SnowflakeIcon,
    title: 'Cold rooms',
    body: 'Store your produce near your farm until you are ready to sell.',
    price: 'Priced per kg, per day',
    link: 'Find a cold room',
    type: 'STATIONARY',
    photo: { sm: coldRoomSm, lg: coldRoomLg, alt: 'Crates of tomatoes, peppers and greens on shelves inside a cold room' },
  },
  {
    icon: TruckIcon,
    title: 'Refrigerated vehicles',
    body: 'Move your produce to market, and it stays cold the whole way.',
    price: 'Priced per trip',
    link: 'Book a vehicle',
    type: 'MOBILE',
    photo: { sm: vehicleSm, lg: vehicleLg, alt: 'Two farmers loading crates of greens into a small refrigerated truck' },
  },
] as const;

function TwoKinds() {
  return (
    <section aria-labelledby="kinds-title">
      <Container className="flex flex-col gap-27 py-72 lg:gap-44 lg:py-116">
        <SectionTitle id="kinds-title">Two ways to keep it cold</SectionTitle>
        <ul className="grid gap-17 lg:grid-cols-2 lg:gap-27">
          {kinds.map(({ icon: Icon, title, body, price, link, type, photo }) => (
            <li key={title} className="overflow-hidden rounded-17">
              <Photo {...photo} className="aspect-[16/9]" />
              <div className="flex flex-col gap-6 bg-surface p-17 lg:p-27">
                <h3 className="flex items-center gap-10 text-20 font-semibold">
                  <Icon aria-hidden="true" className="size-20 text-brand-500" />
                  {title}
                </h3>
                <p className="text-16 text-muted-foreground">{body}</p>
                <p className="text-13 font-semibold">{price}</p>
                <TextLink to={`${to.farmerSearch}?type=${type}`} className="no-underline">
                  {link} <ArrowRightIcon aria-hidden="true" className="size-16" />
                </TextLink>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

// ---------------------------------------------------------------- How it works

const steps = {
  farmer: [
    { title: 'Search', body: 'Tell us where your produce is, what it is, and how much you have.' },
    { title: 'Compare', body: 'See the distance, free space and total price of each unit.' },
    { title: 'Book and pay', body: 'Pay online. We hold your money until the job is done.' },
    { title: 'Track', body: 'Check the temperature of your produce and get SMS updates.' },
  ],
  owner: [
    { title: 'Sign up', body: 'Tell us if you have cold rooms, vehicles, or both.' },
    { title: 'List your units', body: 'Add the capacity, prices and produce you accept.' },
    { title: 'Accept bookings', body: 'Take bookings online, or book for farmers who walk in.' },
    { title: 'Get paid', body: 'We pay you when each job is done, minus our commission.' },
  ],
};

type Audience = keyof typeof steps;

function HowItWorks() {
  const [audience, setAudience] = useState<Audience>('farmer');
  return (
    <section aria-labelledby="how-it-works" className="scroll-mt-17 bg-surface">
      <Container className="flex flex-col gap-27 py-72 lg:gap-44 lg:py-116">
        <SectionTitle id="how-it-works">How it works</SectionTitle>
        {/* Phones show one list at a time. Desktop shows both (DD-015). */}
        <ToggleGroup
          type="single"
          variant="segment"
          value={audience}
          onValueChange={(v) => v && setAudience(v as Audience)}
          aria-label="Show steps for"
          className="bg-surface-highest lg:hidden"
        >
          <ToggleGroupItem value="farmer">For farmers</ToggleGroupItem>
          <ToggleGroupItem value="owner">For owners</ToggleGroupItem>
        </ToggleGroup>
        <div className="grid gap-44 lg:grid-cols-2 lg:gap-72">
          {(['farmer', 'owner'] as const).map((who) => (
            <div key={who} className={cn('flex-col gap-27 lg:flex', audience === who ? 'flex' : 'hidden')}>
              <h3 className="hidden text-16 font-semibold text-primary-strong lg:block">
                {who === 'farmer' ? 'For farmers' : 'For owners'}
              </h3>
              <Steps items={steps[who]} />
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Steps({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ol className="flex flex-col">
      {items.map((step, i) => (
        <li key={step.title} className="relative flex gap-17 pb-27 last:pb-0">
          {i < items.length - 1 && (
            <span aria-hidden="true" className="absolute top-44 bottom-0 left-[21.5px] w-1 bg-border" />
          )}
          <span
            aria-hidden="true"
            className="flex size-44 shrink-0 items-center justify-center rounded-full bg-primary-soft text-16 font-semibold text-primary-strong"
          >
            {i + 1}
          </span>
          <div className="pt-10">
            <p className="text-16 font-semibold">{step.title}</p>
            <p className="text-13 text-muted-foreground">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------- Example result

function ExampleResult() {
  return (
    <section aria-labelledby="example-title">
      <Container className="grid gap-27 py-72 lg:grid-cols-2 lg:items-center lg:gap-72 lg:py-116">
        <div className="flex flex-col gap-10">
          <SectionTitle id="example-title" className="lg:text-33">
            See the price before you book
          </SectionTitle>
          <p className="text-16 text-muted-foreground lg:text-20">
            Every result shows the distance, the free space and the total price for your produce and dates.
          </p>
        </div>
        <figure className="flex flex-col gap-10">
          <div className="flex gap-17 rounded-17 bg-surface p-10 lg:p-17">
            <img
              src={coldRoomSm}
              width={480}
              height={360}
              alt=""
              loading="lazy"
              decoding="async"
              className="w-116 shrink-0 rounded-10 object-cover lg:w-[150px]"
            />
            <div className="flex min-w-0 flex-col gap-4 py-6">
              <p className="text-16 font-semibold">Cold Room A, Bukuru</p>
              <p className="text-13 text-muted-foreground">2.3 km away · 4,500 kg free</p>
              <p className="flex items-baseline gap-6">
                <span className="text-26 font-bold">₦70,000</span>
                <span className="text-13 text-muted-foreground">total</span>
              </p>
              <Badge variant="success">11.8 °C · In range</Badge>
            </div>
          </div>
          <figcaption className="text-13 text-muted-foreground">Example for 500 kg of tomatoes, 7 days.</figcaption>
        </figure>
      </Container>
    </section>
  );
}

// ---------------------------------------------------------------- Owner band

const ownerBenefits = ['List cold rooms, vehicles, or both', 'Book for farmers who walk in', 'See live readings from your units'];

function OwnerBand() {
  return (
    <section aria-labelledby="owner-title" className="bg-brand-800 text-white [&_:focus-visible]:outline-white">
      <Container className="grid gap-27 py-72 lg:grid-cols-2 lg:items-center lg:gap-72 lg:py-116">
        <div className="flex flex-col gap-17">
          <SectionTitle id="owner-title" className="lg:text-42">
            Own a cold room or a refrigerated vehicle?
          </SectionTitle>
          <p className="text-16 text-brand-200">
            Get bookings from farmers near you. You set your prices, and we pay you when each job is done, minus our
            commission.
          </p>
        </div>
        <div className="flex flex-col gap-27">
          <ul className="flex flex-col gap-10">
            {ownerBenefits.map((b) => (
              <li key={b} className="flex items-center gap-10 text-16">
                <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0" />
                {b}
              </li>
            ))}
          </ul>
          <div className="flex flex-col items-center gap-10 lg:flex-row lg:gap-27">
            <Button asChild variant="inverse" size="lg" className="lg:w-auto">
              <Link to={to.ownerSignUp}>
                List your unit <ArrowRightIcon aria-hidden="true" />
              </Link>
            </Button>
            <p className="text-13 text-brand-200">
              Already listed?{' '}
              <Link to={to.logIn} className="inline-flex min-h-44 items-center font-semibold text-white underline underline-offset-4">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

// ---------------------------------------------------------------- Waitlist

// PRD L4. The contract has no waitlist endpoint yet, so the form only checks
// the number and shows the sent state. Connect it when the endpoint exists.
const NIGERIAN_PHONE = /^(?:\+?234|0)[789][01]\d{8}$/;

function Waitlist() {
  const [role, setRole] = useState<'FARMER' | 'OWNER'>('FARMER');
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get('phone') ?? '').trim();
    if (!NIGERIAN_PHONE.test(typed.replace(/[\s-]/g, ''))) {
      setError('Enter an 11-digit phone number, like 0803 123 4567.');
      return;
    }
    setError(null);
    setSentTo(typed);
  }

  return (
    <section aria-labelledby="waitlist-title">
      <Container className="grid gap-27 py-72 lg:grid-cols-2 lg:gap-72 lg:py-116">
        <div className="flex flex-col gap-10">
          <SectionTitle id="waitlist-title" className="lg:text-33">
            Not ready to book yet?
          </SectionTitle>
          <p className="text-16 text-muted-foreground">
            Leave your phone number. We’ll send you an SMS when we open in your area.
          </p>
        </div>
        <div className="rounded-17 bg-surface p-17 lg:p-27">
          {sentTo ? (
            <div role="status" className="flex gap-10">
              <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-success" />
              <div>
                <p className="text-16 font-semibold">You’re on the list</p>
                <p className="text-13 text-muted-foreground">We’ll text {sentTo} when we open in your area.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="flex flex-col gap-17">
              <Field data-invalid={!!error || undefined}>
                <FieldLabel htmlFor="waitlist-phone">Phone number</FieldLabel>
                <Input
                  id="waitlist-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="e.g. 0803 123 4567"
                  aria-invalid={!!error || undefined}
                  aria-describedby={error ? 'waitlist-error' : undefined}
                />
                {error && <FieldError id="waitlist-error">{error}</FieldError>}
              </Field>
              <Field>
                <FieldLabel id="waitlist-role">I am a</FieldLabel>
                <ToggleGroup
                  type="single"
                  value={role}
                  onValueChange={(v) => v && setRole(v as 'FARMER' | 'OWNER')}
                  aria-labelledby="waitlist-role"
                >
                  <ToggleGroupItem value="FARMER">Farmer</ToggleGroupItem>
                  <ToggleGroupItem value="OWNER">Cold storage owner</ToggleGroupItem>
                </ToggleGroup>
                <FieldDescription className="sr-only">Choose one</FieldDescription>
              </Field>
              <Button type="submit" variant="secondary" size="lg">
                Send me updates
              </Button>
            </form>
          )}
        </div>
      </Container>
    </section>
  );
}

// ---------------------------------------------------------------- Footer

const footerLinks = [
  {
    title: 'For farmers',
    links: [
      { label: 'Find a cold room', to: `${to.farmerSearch}?type=STATIONARY` },
      { label: 'Book a vehicle', to: `${to.farmerSearch}?type=MOBILE` },
    ],
  },
  {
    title: 'For owners',
    links: [
      { label: 'List your unit', to: to.ownerSignUp },
      { label: 'Log in', to: to.logIn },
    ],
  },
];

function Footer() {
  return (
    <footer className="bg-surface">
      <Container className="grid gap-27 py-44 lg:grid-cols-[2fr_1fr_1fr] lg:py-72">
        <div className="flex flex-col gap-6">
          <Wordmark />
          <p className="text-13 text-muted-foreground">Cold storage for farmers. Jos, Plateau State, Nigeria.</p>
          <p className="text-13 text-muted-foreground">© 2026 Jos Strawberries and Greens</p>
        </div>
        <div className="grid grid-cols-2 gap-17 lg:contents">
          {footerLinks.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="text-13 text-muted-foreground">{group.title}</p>
              <ul>
                {group.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="inline-flex min-h-44 items-center text-13 hover:text-primary-strong hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </Container>
    </footer>
  );
}
