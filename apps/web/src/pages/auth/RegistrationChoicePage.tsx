import { Link } from 'react-router';
import { ArrowRightIcon, HouseIcon, LeafIcon, SnowflakeIcon, TruckIcon } from 'lucide-react';
import { Wordmark } from '@/components/Wordmark';

const choices = [
  {
    title: 'I am a farmer',
    description: 'Find cold rooms, compare storage options and arrange refrigerated transport for your harvest.',
    detail: 'FOR FARMERS',
    path: '/sign-up',
    icon: LeafIcon,
  },
  {
    title: 'I own a cold room',
    description: 'List your cold-storage facility, set your capacity and pricing, and manage booking requests.',
    detail: 'COLD-ROOM OWNER',
    path: '/owner/sign-up',
    icon: SnowflakeIcon,
  },
  {
    title: 'I own a refrigerated vehicle',
    description: 'Register your refrigerated vehicle, offer transport services and manage delivery requests.',
    detail: 'VEHICLE OWNER',
    path: '/transporter/sign-up',
    icon: TruckIcon,
  },
];

export function RegistrationChoicePage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="mx-auto flex h-72 max-w-[1208px] items-center justify-between px-17 lg:px-44">
        <Link to="/" aria-label="Jos Strawberries and Grains home">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-16">
          <Link
            to="/"
            className="inline-flex min-h-44 items-center gap-6 text-14 font-semibold text-primary-strong"
          >
            <HouseIcon size={17} aria-hidden="true" />
            Home
          </Link>
          <Link to="/login" className="text-14 font-semibold text-primary-strong underline underline-offset-4">
            Log in
          </Link>
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-[760px] flex-col gap-32 px-17 pb-64 pt-40 lg:pt-72">
        <div className="flex flex-col gap-10">
          <p className="text-12 font-semibold uppercase tracking-[0.12em] text-primary-strong">
            Join Jos Strawberries
          </p>
          <h1 className="text-34 font-bold tracking-tight lg:text-42">
            How will you use the platform?
          </h1>
          <p className="max-w-[580px] text-16 text-muted-foreground">
            Choose the option that best describes you. We will take you to the right registration form.
          </p>
        </div>

        <div className="flex flex-col gap-12">
          {choices.map(({ title, description, detail, path, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className="group flex min-h-[132px] items-center gap-17 rounded-17 bg-surface p-20 transition-colors hover:bg-surface-secondary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              <span className="flex size-52 shrink-0 items-center justify-center rounded-14 bg-primary/10 text-primary-strong">
                <Icon size={25} aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-6">
                <span className="text-11 font-semibold tracking-[0.1em] text-primary-strong">{detail}</span>
                <span className="text-18 font-bold">{title}</span>
                <span className="text-14 leading-relaxed text-muted-foreground">{description}</span>
              </span>
              <ArrowRightIcon className="size-20 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          ))}
        </div>

        <p className="text-center text-13 text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary-strong underline underline-offset-4">
            Log in
          </Link>
        </p>
      </section>
    </main>
  );
}
