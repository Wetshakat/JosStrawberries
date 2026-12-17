import { useEffect, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRightIcon,
  CircleCheckIcon,
  SearchIcon,
  ScaleIcon,
  SnowflakeIcon,
  TruckIcon,
} from 'lucide-react';
import { api, unwrap } from '@/lib/api';
import { useReveal } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { findPlace, PLACES } from '@/lib/places';
import { Wordmark } from '@/components/Wordmark';
import { LandingHeader } from './LandingHeader';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import heroLg from '@/assets/photos/hero-960.webp';
import heroSm from '@/assets/photos/hero-480.webp';
import coldRoomLg from '@/assets/photos/cold-room-960.webp';
import coldRoomSm from '@/assets/photos/cold-room-480.webp';
import vehicleLg from '@/assets/photos/vehicle-960.webp';
import vehicleSm from '@/assets/photos/vehicle-480.webp';

// Landing page. Design: Figma "Landing page" (phone 360, desktop 1440).
// Photos are AI placeholders until real photos of Jos exist (DD-017).

// Routes the landing page links to.
const to = {
  farmerSearch: '/farmer/search',
  ownerSignUp: '/owner/sign-up',
  logIn: '/login',
};

type UnitType = 'STATIONARY' | 'MOBILE';

export function LandingPage() {
  const { hash } = useLocation();
  // Blocks marked data-reveal come in as they scroll into view (DD-031).
  const revealScope = useReveal<HTMLElement>();
  // Links from inside the app, such as Account > How it works, arrive with a hash.
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash]);

  return (
    <>
      <LandingHeader />
      <main ref={revealScope}>
        <Hero />
        <Problem />
        <TwoKinds />
        <HowItWorks />
        <OwnerBand />
      </main>
      <Footer />
    </>
  );
}

// ---------------------------------------------------------------- Layout

function Container({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('mx-auto w-full max-w-[1208px] px-17 lg:px-44', className)} {...props} />;
}

function SectionTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('text-26 font-bold lg:text-42', className)} {...props} />;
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

// ---------------------------------------------------------------- Hero

function Hero() {
  return (
    <section aria-labelledby="hero-title">
      <Container className="grid gap-27 pt-17 pb-72 lg:grid-cols-2 lg:items-center lg:gap-72 lg:pt-27">
        <div className="flex flex-col gap-27">
          <div className="flex flex-col gap-17">
            <h1 id="hero-title" data-reveal="load" className="text-42 font-bold lg:text-53">
              Better storage. Smarter movement. Less post-harvest loss.
            </h1>
            <p data-reveal="load" className="text-16 text-muted-foreground lg:text-20">
              Book a cold room near your farm, or a refrigerated vehicle to carry your produce to market. See the full
              price before you pay.
            </p>
          </div>
          <div data-reveal="load">
            <SearchCard />
          </div>
          <p data-reveal="load" className="text-13 text-muted-foreground">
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
    const place = findPlace(params.get('place') ?? '');
    if (place) {
      params.set('place', place.name);
      params.set('lat', String(place.lat));
      params.set('lng', String(place.lng));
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
          <Input id="hero-place" name="place" list="hero-places" placeholder="e.g. Bukuru, Jos South" autoComplete="off" />
          <datalist id="hero-places">
            {PLACES.map((p) => (
              <option key={p.name} value={p.name} />
            ))}
          </datalist>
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
  { icon: SnowflakeIcon, title: 'Find storage', body: 'Explore cold-room options for your harvested produce.' },
  { icon: ScaleIcon, title: 'Compare options', body: 'Review available details before choosing a service.' },
  { icon: TruckIcon, title: 'Move your harvest', body: 'Find refrigerated transport for produce on the move.' },
];

function TrustRow() {
  return (
    <Container>
      <div className="grid gap-24 py-32 sm:grid-cols-3 lg:gap-40 lg:py-48">
        {trust.map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex items-start gap-12">
            <Icon aria-hidden="true" className="mt-2 size-22 shrink-0 text-primary" />
            <div className="flex flex-col gap-4">
              <p className="font-semibold">{title}</p>
              <p className="text-14 text-muted-foreground">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </Container>
  );
}

// ---------------------------------------------------------------- Problem

function Problem() {
  return (
    <section aria-labelledby="problem-title" className="bg-surface">
      <Container data-reveal-children className="grid gap-17 py-72 lg:grid-cols-2 lg:gap-72 lg:py-116">
        <SectionTitle id="problem-title" className="lg:text-33">
          Your harvest deserves a better journey
        </SectionTitle>
        <div className="flex flex-col gap-17 text-16 lg:text-20">
          <p className="text-muted-foreground">
            Finding suitable cold storage and refrigerated transport can take time, especially when options and prices
            are difficult to compare.
          </p>
          <p className="font-semibold">
            Jos Strawberries brings storage providers, transporters and farmers into one connected platform.
          </p>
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
        <SectionTitle id="kinds-title" data-reveal>
          Two ways to keep it cold
        </SectionTitle>
        <ul data-reveal-children className="grid gap-17 lg:grid-cols-2 lg:gap-27">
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
    { title: 'Search', body: 'Choose cold storage or refrigerated transport for your produce.' },
    { title: 'Compare', body: 'Review available services, capacity and listed prices.' },
    { title: 'Request a booking', body: 'Choose an option and submit your booking request.' },
    { title: 'Manage your booking', body: 'Keep track of your booking through your account.' },
  ],
  owner: [
    { title: 'Create an account', body: 'Register your cold-room business on the platform.' },
    { title: 'Add your services', body: 'List your facilities, capacity and prices.' },
    { title: 'Manage requests', body: 'Review and respond to customer booking requests.' },
    { title: 'Keep listings updated', body: 'Maintain accurate service details and availability.' },
  ],
};

type Audience = keyof typeof steps;

function HowItWorks() {
  const [audience, setAudience] = useState<Audience>('farmer');
  return (
    <section aria-labelledby="how-it-works" className="scroll-mt-17 bg-surface">
      <Container className="flex flex-col gap-27 py-72 lg:gap-44 lg:py-116">
        <SectionTitle id="how-it-works" data-reveal>
          How it works
        </SectionTitle>
        {/* Phones show one list at a time. Desktop shows both (DD-015). */}
        <ToggleGroup
          type="single"
          variant="segment"
          value={audience}
          onValueChange={(v) => v && setAudience(v as Audience)}
          aria-label="Show steps for"
          data-reveal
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
    <ol data-reveal-children className="flex flex-col">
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

// ---------------------------------------------------------------- Owner band

const ownerBenefits = [
  'List your cold rooms and services',
  'Set your own prices and capacity',
  'Manage customer booking requests',
];

function OwnerBand() {
  return (
    <section aria-labelledby="owner-title" className="bg-brand-800 text-white [&_:focus-visible]:outline-white">
      <Container className="grid gap-27 py-72 lg:grid-cols-2 lg:items-center lg:gap-72 lg:py-116">
        <div data-reveal className="flex flex-col gap-17">
          <SectionTitle id="owner-title" className="lg:text-42">
            Make your agricultural services easier to find.
          </SectionTitle>
          <p className="text-16 text-brand-200">
            Bring your cold-room business or refrigerated transport service to a platform where farmers can discover
            available options and send booking requests.
          </p>
        </div>
        <div className="flex flex-col gap-27">
          <ul data-reveal-children className="flex flex-col gap-10">
            {ownerBenefits.map((b) => (
              <li key={b} className="flex items-center gap-10 text-16">
                <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0" />
                {b}
              </li>
            ))}
          </ul>
          <div data-reveal className="flex flex-col items-start gap-10 lg:flex-row lg:items-center lg:gap-27">
            <Button asChild variant="inverse" size="lg" className="lg:w-auto">
              <Link to={to.ownerSignUp}>
                Register your business <ArrowRightIcon aria-hidden="true" />
              </Link>
            </Button>
            <Link
              to="/transporter/sign-up"
              className="inline-flex min-h-44 items-center font-semibold text-white underline underline-offset-4"
            >
              Register as a transporter
            </Link>
          </div>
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
    title: 'For service providers',
    links: [
      { label: 'List a cold room', to: to.ownerSignUp },
      { label: 'Register as a transporter', to: '/transporter/sign-up' },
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
          <p className="text-13 text-muted-foreground">© 2026 Jos Strawberries and Grains</p>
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
