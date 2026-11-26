import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config';
import { getAccessToken, onTokensChanged } from '../auth/tokenStore';
import type { Tier } from './types';

export interface AvailabilityPayload {
  eventId: string;
  tiers: Tier[];
  at: string;
}

export type UserEvent =
  | { type: 'booking:confirmed'; bookingId: string; ticketCode?: string }
  | { type: 'booking:expired'; bookingId: string }
  | { type: 'waitlist:promoted'; bookingId: string; eventTitle: string; tierName: string; holdExpiresAt: string };

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, { autoConnect: false });
    // Identity is fixed at handshake, so a new access token needs a fresh connection.
    onTokensChanged(({ accessToken }) => {
      if (!socket) return;
      socket.auth = accessToken ? { token: accessToken } : {};
      if (socket.connected) {
        socket.disconnect();
        if (accessToken) socket.connect();
      }
    });
  }
  return socket;
}

export function connectSocket(): Socket {
  const s = getSocket();
  getAccessToken().then((token) => {
    s.auth = token ? { token } : {};
    if (!s.active) s.connect();
  });
  return s;
}

export function disconnectSocket() {
  socket?.disconnect();
}

export function subscribeToEvent(
  eventId: string,
  onAvailability: (payload: AvailabilityPayload) => void,
) {
  const s = connectSocket();
  const join = () => s.emit('event:subscribe', { eventId });
  s.on('availability', onAvailability);
  s.on('connect', join);
  if (s.connected) join();
  return () => {
    s.off('availability', onAvailability);
    s.off('connect', join);
    if (s.connected) s.emit('event:unsubscribe', { eventId });
  };
}

export function onUserEvent(event: string, handler: (payload: any) => void) {
  const s = getSocket();
  s.on(event, handler);
  return () => {
    s.off(event, handler);
  };
}
