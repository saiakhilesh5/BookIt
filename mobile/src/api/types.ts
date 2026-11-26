export type Role = 'user' | 'organizer' | 'admin';
export type EventStatus = 'draft' | 'pending' | 'published' | 'rejected' | 'cancelled';
export type BookingStatus = 'held' | 'confirmed' | 'cancelled' | 'expired' | 'refunded';
export type EventCategory =
  | 'Music'
  | 'Sports'
  | 'Tech'
  | 'Business'
  | 'Arts'
  | 'Food'
  | 'Health'
  | 'Education'
  | 'Travel'
  | 'Other';

export const EVENT_CATEGORIES: EventCategory[] = [
  'Music', 'Sports', 'Tech', 'Business', 'Arts', 'Food', 'Health', 'Education', 'Travel', 'Other',
];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface Meta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ListResponse<T> {
  items: T[];
  meta: Meta;
}

export interface Location {
  venue: string;
  city: string;
}

export interface Tier {
  id: string;
  name: string;
  price: number;
  capacity: number;
  sold: number;
  held: number;
  available: number;
  waitlistCount?: number;
}

export interface EventSummary {
  id: string;
  organizer?: { id?: string; name: string };
  title: string;
  description: string;
  category: EventCategory;
  location: Location;
  startsAt: string;
  endsAt: string;
  images: string[];
  status: EventStatus;
  tiers: Tier[];
  views: number;
  createdAt: string;
  stats?: OrganizerEventStats;
}

export interface EventDetail extends EventSummary {
  isOwner: boolean;
  rejectionReason?: string;
}

export interface EventRef {
  id: string;
  title: string;
  startsAt: string;
  endsAt?: string;
  status: EventStatus;
  images: string[];
  location: Location;
  category: EventCategory;
  tiers?: Tier[];
}

export interface Booking {
  id: string;
  event: string | EventRef;
  user: string | { id: string; name: string; email: string };
  tierId: string;
  tierName: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  totalAmount: number;
  promoCode?: string;
  status: BookingStatus;
  source: 'user' | 'waitlist';
  holdExpiresAt?: string;
  payment?: { method?: string; ref?: string; paidAt?: string; failureReason?: string };
  ticketCode?: string;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  event: string | EventRef;
  tierId: string;
  quantity: number;
  status: 'waiting' | 'promoted' | 'removed';
  createdAt: string;
}

export interface Promo {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  event: string | null;
  isActive: boolean;
}

export interface OrganizerEventStats {
  totalCapacity: number;
  sold: number;
  bookings: number;
  ticketsSold: number;
  revenue: number;
  activeHolds: number;
}

export interface EventStats {
  event: { id: string; title: string; status: EventStatus; startsAt: string; capacity: number };
  totals: {
    revenue: number;
    confirmed: number;
    held: number;
    cancelled: number;
    refunded: number;
    bookings: number;
  };
  tiers: { name: string; capacity: number; sold: number; held: number; available: number }[];
  byDay: { _id: string; tickets: number; revenue: number }[];
  byTier: { _id: string; tierName: string; tickets: number; revenue: number }[];
}

export interface AdminStats {
  users: { total: number; user?: number; organizer?: number; admin?: number; recent: User[] };
  events: { total: number; published: number; pending: number; draft: number; cancelled: number };
  bookings: {
    total: number;
    confirmed: number;
    held: number;
    cancelled: number;
    refunded: number;
    expired: number;
    ticketsSold: number;
  };
  revenue: { total: number; tickets: number; byDay: { _id: string; revenue: number; tickets: number }[] };
  topEvents: { id: string; title: string; startsAt: string; revenue: number; tickets: number }[];
}

export interface PendingEvent extends EventSummary {
  organizer: { id: string; name: string; email: string };
}

export interface AuditLog {
  id: string;
  actorLabel: string;
  action: string;
  entityType: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface Mail {
  id: string;
  toEmail: string;
  subject: string;
  template: string;
  body: string;
  status: 'queued' | 'sent' | 'failed';
  createdAt: string;
}

export interface VerifyResult {
  valid: boolean;
  status: BookingStatus;
  eventTitle?: string;
  tierName: string;
  quantity: number;
  holder?: string;
  startsAt?: string;
  venue?: string;
}

export interface TierInput {
  id?: string;
  name: string;
  price: string;
  capacity: string;
}

export interface EventPayload {
  title: string;
  description: string;
  category: EventCategory;
  venue: string;
  city: string;
  startsAt: Date;
  endsAt: Date;
  images: string[];
  tiers: { id?: string; name: string; price: number; capacity: number }[];
  submit: boolean;
}
