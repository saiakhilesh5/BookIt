import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { newIdempotencyKey, request, requestBytes, requestList } from './client';
import type {
  AdminStats,
  AuditLog,
  Booking,
  EventDetail,
  EventPayload,
  EventStats,
  EventSummary,
  Mail,
  PendingEvent,
  Promo,
  Role,
  User,
  VerifyResult,
  WaitlistEntry,
} from './types';

export interface Card {
  number: string;
  name: string;
  expMonth: number;
  expYear: number;
  cvc: string;
}

export interface EventListParams {
  q?: string;
  category?: string;
  city?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export const useEventMeta = () =>
  useQuery({
    queryKey: ['events', 'meta'],
    queryFn: () => request<{ categories: string[]; cities: string[]; totalUpcoming: number }>('/events/meta'),
    staleTime: 60_000,
  });

export const useFeatured = () =>
  useQuery({ queryKey: ['events', 'featured'], queryFn: () => request<EventSummary[]>('/events/featured') });

export const useEvents = (params: EventListParams) =>
  useQuery({
    queryKey: ['events', 'list', params],
    queryFn: () => requestList<EventSummary>('/events', { query: { ...params } }),
    placeholderData: (prev) => prev,
  });

export function useEventsInfinite(filters: EventListParams) {
  return useInfiniteQuery({
    queryKey: ['events', 'search', filters],
    queryFn: ({ pageParam }) =>
      requestList<EventSummary>('/events', { query: { ...filters, page: pageParam as number, limit: 10 } }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta && last.meta.page < last.meta.pages ? last.meta.page + 1 : undefined),
  });
}

export const useEvent = (id: string) =>
  useQuery({
    queryKey: ['event', id],
    queryFn: () => request<EventDetail>(`/events/${id}`),
    enabled: Boolean(id),
  });

export const useMyEvents = (enabled = true) =>
  useQuery({ queryKey: ['events', 'mine'], queryFn: () => request<EventSummary[]>('/events/mine'), enabled });

export const useEventStats = (id: string) =>
  useQuery({
    queryKey: ['event-stats', id],
    queryFn: () => request<EventStats>(`/events/${id}/stats`),
    enabled: Boolean(id),
  });

export const useMyBookings = (enabled = true) =>
  useQuery({ queryKey: ['bookings'], queryFn: () => request<Booking[]>('/bookings/me'), enabled });

export const useBooking = (id: string) =>
  useQuery({
    queryKey: ['booking', id],
    queryFn: () => request<Booking>(`/bookings/${id}`),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.status === 'held' ? 15_000 : false),
  });

export const useMyWaitlist = (enabled = true) =>
  useQuery({ queryKey: ['waitlist'], queryFn: () => request<WaitlistEntry[]>('/waitlist/me'), enabled });

export const usePromos = (enabled = true) =>
  useQuery({ queryKey: ['promos'], queryFn: () => request<Promo[]>('/promos'), enabled });

export const useAdminStats = (enabled = true) =>
  useQuery({ queryKey: ['admin', 'stats'], queryFn: () => request<AdminStats>('/admin/stats'), enabled });

export const useAdminUsers = (params: { q: string; role: string; page: number }, enabled = true) =>
  useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: () => requestList<User>('/admin/users', { query: { ...params, limit: 20 } }),
    placeholderData: (prev) => prev,
    enabled,
  });

export const usePendingEvents = (enabled = true) =>
  useQuery({ queryKey: ['admin', 'pending'], queryFn: () => request<PendingEvent[]>('/admin/events/pending'), enabled });

export const useAuditLogs = (params: { action: string; page: number }, enabled = true) =>
  useQuery({
    queryKey: ['admin', 'logs', params],
    queryFn: () => requestList<AuditLog>('/admin/audit-logs', { query: { ...params, limit: 20 } }),
    placeholderData: (prev) => prev,
    enabled,
  });

export const useMailOutbox = (page: number, enabled = true) =>
  useQuery({
    queryKey: ['admin', 'mails', page],
    queryFn: () => requestList<Mail>('/admin/mails', { query: { page } }),
    placeholderData: (prev) => prev,
    enabled,
  });

export const useVerifyTicket = () =>
  useMutation({
    mutationFn: (code: string) => request<VerifyResult>(`/bookings/verify/${encodeURIComponent(code)}`),
    retry: false,
  });

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { eventId: string; tierId: string; quantity: number; promoCode?: string }) =>
      request<Booking>('/bookings', {
        method: 'POST',
        body: input,
        headers: { 'Idempotency-Key': newIdempotencyKey() },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['event'] });
      qc.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function usePayBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { bookingId: string; card: Card }) =>
      request<Booking>(`/bookings/${input.bookingId}/pay`, { method: 'POST', body: { card: input.card } }),
    onSuccess: (booking) => {
      qc.invalidateQueries({ queryKey: ['booking', booking.id] });
      qc.invalidateQueries({ queryKey: ['bookings'] });
      qc.invalidateQueries({ queryKey: ['event'] });
    },
  });
}

export function useApplyPromo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { bookingId: string; code: string }) =>
      request<Booking>(`/bookings/${input.bookingId}/promo`, { method: 'POST', body: { code: input.code } }),
    onSuccess: (_booking, input) => qc.invalidateQueries({ queryKey: ['booking', input.bookingId] }),
  });
}

export function useRemovePromo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) =>
      request<Booking>(`/bookings/${bookingId}/promo`, { method: 'DELETE' }),
    onSuccess: (_booking, bookingId) => qc.invalidateQueries({ queryKey: ['booking', bookingId] }),
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) =>
      request<{ booking: Booking; refunded: boolean }>(`/bookings/${bookingId}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bookings'] });
      qc.invalidateQueries({ queryKey: ['booking'] });
      qc.invalidateQueries({ queryKey: ['event'] });
    },
  });
}

export async function downloadTicket(bookingId: string, title: string) {
  const bytes = await requestBytes(`/bookings/${bookingId}/ticket`);
  const file = new File(Paths.cache, `bookit-ticket-${bookingId}.pdf`);
  file.create();
  await file.write(new Uint8Array(bytes));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: `Ticket — ${title}` });
}

export function useJoinWaitlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { eventId: string; tierId: string; quantity: number }) =>
      request<{ entry: WaitlistEntry; position: number }>(`/events/${input.eventId}/waitlist`, {
        method: 'POST',
        body: { tierId: input.tierId, quantity: input.quantity },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['waitlist'] });
      qc.invalidateQueries({ queryKey: ['event'] });
    },
  });
}

export function useLeaveWaitlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { eventId: string; tierId: string }) =>
      request(`/events/${input.eventId}/waitlist`, { method: 'DELETE', body: { tierId: input.tierId } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['waitlist'] });
      qc.invalidateQueries({ queryKey: ['event'] });
    },
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: EventPayload) => request<EventSummary>('/events', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events', 'mine'] }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; body: Partial<EventPayload> }) =>
      request<EventSummary>(`/events/${input.id}`, { method: 'PATCH', body: input.body }),
    onSuccess: (event) => {
      qc.invalidateQueries({ queryKey: ['events', 'mine'] });
      qc.invalidateQueries({ queryKey: ['event', event.id] });
      qc.invalidateQueries({ queryKey: ['event-stats', event.id] });
    },
  });
}

export function useCancelEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(`/events/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events'] }),
  });
}

export interface PromoInput {
  code: string;
  type: 'percent' | 'flat';
  value: number;
  maxUses: number | null;
  expiresAt: string | null;
  event: string | null;
}

export function useCreatePromo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PromoInput) => request<Promo>('/promos', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promos'] }),
  });
}

export function useApproveEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(`/admin/events/${id}/approve`, { method: 'PATCH' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useRejectEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; reason: string }) =>
      request(`/admin/events/${input.id}/reject`, { method: 'PATCH', body: { reason: input.reason } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export function useChangeUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; role: Role }) =>
      request(`/admin/users/${input.id}/role`, { method: 'PATCH', body: { role: input.role } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useToggleUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; isActive: boolean }) =>
      request(`/admin/users/${input.id}/status`, { method: 'PATCH', body: { isActive: input.isActive } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}
