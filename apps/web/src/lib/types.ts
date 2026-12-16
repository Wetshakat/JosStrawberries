// Short names for the API types. They come from packages/contract/openapi.yaml.
// After a contract change, run `npm run contract:types` in the repository root.
import type { components } from '@jos-sg/contract';

type Schemas = components['schemas'];

// Core enums from the contract
export type UnitType = Schemas['UnitType'];
export type OwnerUnitTypes = Schemas['OwnerUnitTypes'];
export type ApprovalStatus = Schemas['ApprovalStatus'];
export type UnitStatus = Schemas['UnitStatus'];
export type BookingStatus = Schemas['BookingStatus'];
export type TripStage = Schemas['TripStage'];
export type PaymentStatus = Schemas['PaymentStatus'];

// Role: the contract defines FARMER | OWNER | ADMIN.
// The real backend uses CUSTOMER | MERCHANT | TRANSPORTER | ADMIN.
// Our adapter maps CUSTOMER→FARMER, MERCHANT→OWNER before the frontend sees them.
// We extend the type to also allow TRANSPORTER so the router and guards compile.
export type Role = Schemas['Role'] | 'TRANSPORTER';

export type Money = Schemas['Money'];
export type Location = Schemas['Location'];
export type PageMeta = Schemas['PageMeta'];
export type ApiErrorBody = Schemas['Error'];

// User: extend to allow TRANSPORTER role and optional phone (backend stores email OR phone)
export type User = Omit<Schemas['User'], 'role' | 'phone'> & {
  role: Role;
  phone?: string;
  email?: string;
};
export type AuthResponse = Omit<Schemas['AuthResponse'], 'user'> & { user: User };
export type Tokens = Schemas['Tokens'] & { token?: string };
export type MeResponse = Omit<Schemas['MeResponse'], 'user'> & { user: User };
export type OwnerProfile = Schemas['OwnerProfile'];
export type OwnerProfileInput = Schemas['OwnerProfileInput'];
export type PayoutAccountInput = Schemas['PayoutAccountInput'];
export type Bank = Schemas['Bank'];

export type ProduceType = Schemas['ProduceType'];
export type Unit = Schemas['Unit'];
export type UnitInput = Schemas['UnitInput'];
export type StationarySearchResult = Schemas['StationarySearchResult'];
export type MobileSearchResult = Schemas['MobileSearchResult'];

export type Booking = Omit<Schemas['Booking'], 'farmer'> & {
  farmer: Omit<Schemas['Booking']['farmer'], 'phone'> & {
    phone?: Schemas['Booking']['farmer']['phone'];
  };
};
export type PriceBreakdown = Schemas['PriceBreakdown'];
export type QuoteResponse = Schemas['QuoteResponse'];

export type Reading = Schemas['Reading'];
export type Alert = Schemas['Alert'];
export type Notification = Schemas['Notification'];
export type AdminOverview = Schemas['AdminOverview'];
