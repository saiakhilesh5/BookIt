import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { useRequireAuth } from '../../src/auth/useRequireAuth';
import { ApiError, errorMessage } from '../../src/api/client';
import {
  downloadTicket,
  useApplyPromo,
  useBooking,
  useCancelBooking,
  usePayBooking,
  useRemovePromo,
} from '../../src/api/hooks';
import { theme } from '../../src/theme';
import { fmtCountdown, fmtDateTime, fmtMoney } from '../../src/utils/format';
import type { Booking } from '../../src/api/types';
import { Icon } from '../../src/components/Icon';
import { Badge, Button, Card, ConfirmDialog, ErrorState, Field, Screen, Spinner, Text, useToast } from '../../src/components/ui';

const TEST_CARDS = [
  { label: 'Pays', hint: '4242…', number: '4242 4242 4242 4242' },
  { label: 'Declined', hint: '…0002', number: '4000 0000 0000 0002' },
  { label: 'Insufficient', hint: '…9995', number: '4000 0000 0000 9995' },
];

const formatExpiry = (text: string) => {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

export default function CheckoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const status = useRequireAuth(`/checkout/${id ?? ''}`);
  const { show } = useToast();
  const query = useBooking(id);
  const pay = usePayBooking();
  const cancel = useCancelBooking();
  const applyPromo = useApplyPromo();
  const removePromo = useRemovePromo();

  const [promoCode, setPromoCode] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState(user?.name ?? '');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [paidBookingId, setPaidBookingId] = useState<string | null>(null);

  const booking = query.data;
  const event = booking && typeof booking.event !== 'string' ? booking.event : null;
  const isHeld = booking?.status === 'held';
  const isConfirmed = booking?.status === 'confirmed';
  const holdDeadline = booking?.holdExpiresAt ? new Date(booking.holdExpiresAt).getTime() : null;

  const justPaid = paidBookingId === id;

  const submitPayment = async () => {
    if (!booking) return;
    const match = /^(\d{2})\/(\d{2}|\d{4})$/.exec(expiry.trim());
    const expMonth = match ? Number(match[1]) : 0;
    const expYear = match ? (match[2].length === 2 ? 2000 + Number(match[2]) : Number(match[2])) : 0;
    const fail = (message: string) => setFormError(message);

    if (cardNumber.replace(/\D/g, '').length < 12) return fail('Enter a valid card number');
    if (cardName.trim().length < 2) return fail('Enter the name on the card');
    if (!match || expMonth < 1 || expMonth > 12) return fail('Expiry must be MM/YY');
    if (!/^\d{3,4}$/.test(cvc)) return fail('CVC must be 3 or 4 digits');
    setFormError('');

    try {
      const confirmed = await pay.mutateAsync({
        bookingId: booking.id,
        card: { number: cardNumber, name: cardName.trim(), expMonth, expYear, cvc },
      });
      setPaidBookingId(confirmed.id);
      show(`Payment received — ticket ${confirmed.ticketCode}`, 'green');
    } catch (err) {
      show(errorMessage(err), 'rose');
      query.refetch();
    }
  };

  const submitPromo = async () => {
    if (!booking || !promoCode.trim()) return;
    try {
      await applyPromo.mutateAsync({ bookingId: booking.id, code: promoCode.trim().toUpperCase() });
      setPromoCode('');
    } catch (err) {
      show(errorMessage(err), 'rose');
    }
  };

  const doCancel = async () => {
    if (!booking) return;
    try {
      const result = await cancel.mutateAsync(booking.id);
      setConfirmCancel(false);
      show(result.refunded ? 'Booking cancelled — payment refunded' : 'Booking cancelled', 'neutral');
      router.back();
    } catch (err) {
      setConfirmCancel(false);
      show(errorMessage(err), 'rose');
    }
  };

  const onDownload = async () => {
    if (!booking || !event) return;
    setDownloading(true);
    try {
      await downloadTicket(booking.id, event.title);
    } catch (err) {
      show(errorMessage(err, "Couldn't download the ticket."), 'rose');
    } finally {
      setDownloading(false);
    }
  };

  const handleExpiry = () => {
    if (!isHeld) return;
    query.refetch();
  };

  return (
    <Screen keyboard contentStyle={{ paddingTop: 16 }}>
      {status === 'loading' || query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <ErrorState
          message={
            query.error instanceof ApiError && query.error.status === 404
              ? 'This booking no longer exists.'
              : errorMessage(query.error, "Couldn't load this booking.")
          }
          onRetry={() => query.refetch()}
        />
      ) : booking && event ? (
        <View style={{ gap: 14 }}>
          <StatusBanner
            booking={booking}
            eventId={event.id}
            justPaid={justPaid}
            holdDeadline={holdDeadline}
            onHoldExpired={handleExpiry}
          />

          <Card>
            <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <View style={styles.thumb}>
                <Icon name="image" size={22} color={theme.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text size={16} weight="bold" numberOfLines={2}>
                  {event.title}
                </Text>
                <Text size={13} tone="muted" style={{ marginTop: 4 }}>
                  {fmtDateTime(event.startsAt)} · {event.location.city}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <Badge tone="brand">{booking.tierName}</Badge>
                  <Badge tone="neutral">
                    {booking.quantity} ticket{booking.quantity === 1 ? '' : 's'}
                  </Badge>
                </View>
                <Text size={12} tone="faint" style={{ marginTop: 8 }}>
                  Booking ref <Text mono size={12} tone="text2">{booking.id.slice(-8).toUpperCase()}</Text>
                </Text>
              </View>
            </View>
          </Card>

          {isHeld && (
            <Card>
              <SectionLabel>Promo code</SectionLabel>
              {booking.promoCode ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Icon name="tag" size={18} color={theme.green} />
                  <Text size={15} weight="semibold" tone="green" style={{ flex: 1, marginLeft: 8 }}>
                    {booking.promoCode}
                  </Text>
                  <Button
                    label="Remove"
                    size="sm"
                    variant="ghost"
                    loading={removePromo.isPending}
                    onPress={() => removePromo.mutate(booking.id)}
                  />
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Field
                    value={promoCode}
                    onChangeText={(text) => setPromoCode(text.toUpperCase())}
                    placeholder="e.g. LAUNCH20"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Apply"
                    variant="secondary"
                    loading={applyPromo.isPending}
                    onPress={submitPromo}
                    disabled={!promoCode.trim()}
                  />
                </View>
              )}
            </Card>
          )}

          <Card>
            <SectionLabel>Price details</SectionLabel>
            <PriceRow label={`${fmtMoney(booking.unitPrice)} × ${booking.quantity}`} value={fmtMoney(booking.unitPrice * booking.quantity)} />
            <PriceRow
              label="Discount"
              value={`− ${fmtMoney(booking.discountAmount)}`}
              tone={booking.discountAmount ? 'green' : 'faint'}
            />
            <View style={styles.rule} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
              <Text size={16} weight="bold">
                Total
              </Text>
              <Text size={18} weight="bold" tone="brandLight">
                {fmtMoney(booking.totalAmount)}
              </Text>
            </View>
          </Card>

          {isHeld && (
            <Card>
              <SectionLabel>Payment</SectionLabel>
              <Text size={12} tone="faint" style={{ marginBottom: 12, lineHeight: 18 }}>
                Mock gateway — no real charge. Tap a test card to fill the form.
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {TEST_CARDS.map((card) => (
                  <Pressable
                    key={card.number}
                    onPress={() => setCardNumber(card.number)}
                    style={({ pressed }) => [styles.testCard, cardNumber === card.number && styles.testCardActive, pressed && { opacity: 0.8 }]}
                  >
                    <Text size={12} weight="semibold" tone={cardNumber === card.number ? 'brandLight' : 'text2'}>
                      {card.label}
                    </Text>
                    <Text size={11} tone="faint">
                      {card.hint}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Field
                label="Card number"
                value={cardNumber}
                onChangeText={setCardNumber}
                placeholder="1234 5678 9012 3456"
                keyboardType="number-pad"
                maxLength={23}
                style={{ marginTop: 16 }}
              />
              <Field
                label="Name on card"
                value={cardName}
                onChangeText={setCardName}
                placeholder="Alex Doe"
                autoCapitalize="words"
                style={{ marginTop: 12 }}
              />
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <Field
                  label="Expiry"
                  value={expiry}
                  onChangeText={(text) => setExpiry(formatExpiry(text))}
                  placeholder="MM/YY"
                  keyboardType="number-pad"
                  maxLength={5}
                  style={{ flex: 1 }}
                />
                <Field
                  label="CVC"
                  value={cvc}
                  onChangeText={setCvc}
                  placeholder="123"
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry
                  style={{ flex: 1 }}
                />
              </View>
              {formError ? (
                <Text size={13} tone="rose" style={{ marginTop: 10 }}>
                  {formError}
                </Text>
              ) : null}
              <Button
                label={`Pay ${fmtMoney(booking.totalAmount)}`}
                icon="lock"
                size="lg"
                loading={pay.isPending}
                onPress={submitPayment}
                style={{ marginTop: 16 }}
              />
              <Text size={12} tone="faint" style={{ marginTop: 10, textAlign: 'center' }}>
                Seats are held for you until the timer runs out.
              </Text>
            </Card>
          )}

          {isConfirmed && (
            <Card>
              <SectionLabel>Your ticket</SectionLabel>
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <View style={styles.qrPlaceholder}>
                  <Icon name="ticket" size={34} color={theme.brandLight} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text size={12} tone="muted">
                    Ticket code
                  </Text>
                  <Text size={19} weight="bold" mono tone="brandLight">
                    {booking.ticketCode ?? '—'}
                  </Text>
                  <Text size={13} tone="text2" style={{ marginTop: 4 }}>
                    {booking.quantity} × {booking.tierName}
                  </Text>
                </View>
              </View>
              <Button
                label={downloading ? 'Preparing…' : 'Download ticket (PDF)'}
                variant="secondary"
                icon="download"
                loading={downloading}
                onPress={onDownload}
                style={{ marginTop: 16 }}
              />
              <Button
                label="Cancel booking"
                variant="danger"
                size="sm"
                onPress={() => setConfirmCancel(true)}
                style={{ marginTop: 8 }}
              />
            </Card>
          )}
        </View>
      ) : null}

      <ConfirmDialog
        visible={confirmCancel}
        title="Cancel this booking?"
        message="Your seats will be released and any payment refunded to your card."
        confirmLabel="Cancel booking"
        danger
        loading={cancel.isPending}
        onConfirm={doCancel}
        onClose={() => setConfirmCancel(false)}
      />
    </Screen>
  );
}

function StatusBanner({
  booking,
  eventId,
  justPaid,
  holdDeadline,
  onHoldExpired,
}: {
  booking: Booking;
  eventId: string;
  justPaid: boolean;
  holdDeadline: number | null;
  onHoldExpired: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const expired = booking.status === 'held' && holdDeadline !== null && now >= holdDeadline;

  useEffect(() => {
    if (booking.status !== 'held' || holdDeadline === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [booking.status, holdDeadline]);

  // The server releases the hold lazily, so nudge it once to mark the booking expired.
  const nudged = useRef(false);
  useEffect(() => {
    if (expired && !nudged.current) {
      nudged.current = true;
      onHoldExpired();
    }
  }, [expired, onHoldExpired]);

  if (justPaid || booking.status === 'confirmed') {
    return (
      <View style={[styles.banner, { borderColor: 'rgba(52, 211, 153, 0.4)', backgroundColor: 'rgba(52, 211, 153, 0.08)' }]}>
        <Icon name="check-circle" size={22} color={theme.green} />
        <Text size={15} weight="semibold" tone="green" style={{ flex: 1 }}>
          {justPaid ? 'Payment successful' : 'Booking confirmed'}
        </Text>
      </View>
    );
  }

  if (booking.status === 'held' && holdDeadline !== null) {
    const left = holdDeadline - now;
    if (expired) {
      return (
        <View style={[styles.banner, { borderColor: 'rgba(251, 191, 36, 0.4)' }]}>
          <Icon name="clock" size={22} color={theme.amber} />
          <Text size={15} weight="semibold" tone="amber" style={{ flex: 1 }}>
            Hold expired — book again
          </Text>
        </View>
      );
    }
    return (
      <View style={[styles.banner, { borderColor: 'rgba(251, 191, 36, 0.4)', backgroundColor: 'rgba(251, 191, 36, 0.08)' }]}>
        <Icon name="timer" size={22} color={theme.amber} />
        <View style={{ flex: 1 }}>
          <Text size={14} tone="text2">
            Seats held for{' '}
            <Text size={14} weight="bold" tone="amber" mono>
              {fmtCountdown(left)}
            </Text>
          </Text>
          <Text size={12} tone="muted">
            Complete payment to confirm
          </Text>
        </View>
      </View>
    );
  }

  if (booking.status === 'expired') {
    return (
      <View style={[styles.banner, { borderColor: 'rgba(251, 191, 36, 0.4)' }]}>
        <Icon name="clock" size={22} color={theme.amber} />
        <Text size={15} weight="semibold" tone="amber" style={{ flex: 1 }}>
          This hold expired before payment
        </Text>
        <Button label="Book again" size="sm" variant="secondary" onPress={() => router.replace(`/event/${eventId}`)} />
      </View>
    );
  }

  return (
    <View style={styles.banner}>
      <Icon name="info" size={22} color={theme.muted} />
      <Text size={15} weight="semibold" tone="text2" style={{ flex: 1 }}>
        This booking is {booking.status}
      </Text>
    </View>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text size={13} weight="semibold" tone="muted" style={{ marginBottom: 10, textTransform: 'uppercase' }}>
      {children}
    </Text>
  );
}

function PriceRow({ label, value, tone }: { label: string; value: string; tone?: 'green' | 'faint' | 'text' }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
      <Text size={14} tone="text2">
        {label}
      </Text>
      <Text size={14} weight="medium" tone={tone ?? 'text'}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 52, height: 52, borderRadius: theme.radius, backgroundColor: theme.surface3, alignItems: 'center', justifyContent: 'center' },
  rule: { height: 1, backgroundColor: theme.border, marginTop: 8 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: theme.radiusLg,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  testCard: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface2,
    alignItems: 'center',
  },
  testCardActive: { borderColor: theme.brand, backgroundColor: 'rgba(139, 92, 246, 0.14)' },
  qrPlaceholder: { width: 72, height: 72, borderRadius: theme.radius, backgroundColor: 'rgba(139, 92, 246, 0.14)', alignItems: 'center', justifyContent: 'center' },
});
