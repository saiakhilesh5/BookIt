import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/auth/AuthContext';
import { useRequireAuth } from '../src/auth/useRequireAuth';
import { errorMessage } from '../src/api/client';
import {
  useAdminStats,
  useAdminUsers,
  useApproveEvent,
  useAuditLogs,
  useChangeUserRole,
  useMailOutbox,
  usePendingEvents,
  useRejectEvent,
  useToggleUserActive,
} from '../src/api/hooks';
import { theme } from '../src/theme';
import { fmtCompact, fmtDate, fmtDateTime, fmtMoney } from '../src/utils/format';
import type { AuditLog, Mail, PendingEvent, Role, User } from '../src/api/types';
import { Icon } from '../src/components/Icon';
import { AreaChart } from '../src/components/charts';
import {
  Badge,
  Button,
  Card,
  ChoiceSheet,
  EmptyState,
  ErrorState,
  Field,
  Screen,
  Segmented,
  Sheet,
  Spinner,
  StatCard,
  Text,
  useToast,
} from '../src/components/ui';

type Section = 'overview' | 'approvals' | 'users' | 'audit' | 'mail';

const ROLE_TONE = { admin: 'rose', organizer: 'sky', user: 'brand' } as const;

export default function AdminScreen() {
  const status = useRequireAuth('/admin');
  const { user } = useAuth();
  const isAdmin = status === 'authed' && user?.role === 'admin';
  const [section, setSection] = useState<Section>('overview');

  useEffect(() => {
    if (status === 'authed' && user && user.role !== 'admin') router.replace('/account');
  }, [status, user]);

  if (status === 'loading') {
    return (
      <Screen>
        <Spinner />
      </Screen>
    );
  }
  if (!isAdmin) return null;

  return (
    <Screen contentStyle={{ paddingTop: 16 }}>
      <Segmented
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'approvals', label: 'Approvals' },
          { value: 'users', label: 'Users' },
          { value: 'audit', label: 'Audit' },
          { value: 'mail', label: 'Mail' },
        ]}
        value={section}
        onChange={setSection}
      />
      <View style={{ marginTop: 18 }}>
        {section === 'overview' && <Overview />}
        {section === 'approvals' && <Approvals />}
        {section === 'users' && <Users selfId={user!.id} />}
        {section === 'audit' && <AuditLogView />}
        {section === 'mail' && <MailOutbox />}
      </View>
    </Screen>
  );
}

/* --------------------------------- Overview -------------------------------- */

function Overview() {
  const stats = useAdminStats();

  if (stats.isPending) return <Spinner />;
  if (stats.isError) return <ErrorState message={errorMessage(stats.error)} onRetry={() => stats.refetch()} />;

  const data = stats.data!;
  const byDay = data.revenue.byDay.slice(-14);

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <StatCard label="Total users" value={fmtCompact(data.users.total)} icon="users" hint={`${data.users.organizer ?? 0} organizers`} />
        <StatCard label="Events" value={fmtCompact(data.events.total)} icon="calendar" tone="sky" hint={`${data.events.pending} pending`} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <StatCard label="Bookings" value={fmtCompact(data.bookings.confirmed)} icon="ticket" hint={`${fmtCompact(data.bookings.ticketsSold)} tickets`} />
        <StatCard label="Revenue" value={fmtMoney(data.revenue.total)} icon="dollar" tone="green" hint={`${fmtCompact(data.revenue.tickets)} tickets`} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <StatCard label="On hold" value={fmtCompact(data.bookings.held)} icon="timer" tone="amber" />
        <StatCard label="Cancelled / refunded" value={fmtCompact(data.bookings.cancelled + data.bookings.refunded)} icon="ban" tone="rose" />
      </View>

      <Card style={{ marginTop: 12 }}>
        <Text size={15} weight="semibold">
          Revenue · last 14 days
        </Text>
        <View style={{ marginTop: 14 }}>
          <AreaChart data={byDay.map((d) => d.revenue)} labels={byDay.map((d, i) => (i % 3 === 0 ? shortDay(d._id) : ''))} />
        </View>
      </Card>

      <Text size={16} weight="bold" style={{ marginTop: 20, marginBottom: 10 }}>
        Top events
      </Text>
      {data.topEvents.length === 0 ? (
        <EmptyState icon="bar-chart" title="No sales yet" />
      ) : (
        data.topEvents.map((event, index) => (
          <Card key={event.id} onPress={() => router.push(`/event/${event.id}`)} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text size={15} weight="bold" tone="brandLight" mono style={{ width: 22 }}>
                {index + 1}
              </Text>
              <View style={{ flex: 1 }}>
                <Text size={15} weight="semibold" numberOfLines={1}>
                  {event.title}
                </Text>
                <Text size={12.5} tone="muted">
                  {fmtDate(event.startsAt)} · {event.tickets} tickets
                </Text>
              </View>
              <Text size={15} weight="bold" tone="green">
                {fmtMoney(event.revenue)}
              </Text>
            </View>
          </Card>
        ))
      )}

      <Text size={13} tone="muted" style={{ marginTop: 8 }}>
        Status mix · events: {data.events.published} published, {data.events.pending} pending, {data.events.draft} draft,{' '}
        {data.events.cancelled} cancelled
      </Text>
    </View>
  );
}

/* -------------------------------- Approvals -------------------------------- */

function Approvals() {
  const pending = usePendingEvents();
  const approve = useApproveEvent();
  const reject = useRejectEvent();
  const { show } = useToast();
  const [rejecting, setRejecting] = useState<PendingEvent | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const doApprove = async (event: PendingEvent) => {
    try {
      await approve.mutateAsync(event.id);
      show(`"${event.title}" approved`, 'green');
    } catch (err) {
      show(errorMessage(err), 'rose');
    }
  };

  const doReject = async () => {
    if (!rejecting) return;
    if (reason.trim().length < 3) return setError('Give a reason of at least 3 characters');
    setError('');
    try {
      await reject.mutateAsync({ id: rejecting.id, reason: reason.trim() });
      show('Event rejected', 'neutral');
      setRejecting(null);
      setReason('');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (pending.isPending) return <Spinner />;
  if (pending.isError) return <ErrorState message={errorMessage(pending.error)} onRetry={() => pending.refetch()} />;

  if (!pending.data || pending.data.length === 0) {
    return <EmptyState icon="check-circle" title="All caught up" hint="No events are waiting for review." />;
  }

  return (
    <View>
      <Text size={13} tone="muted" style={{ marginBottom: 12 }}>
        {pending.data.length} event{pending.data.length === 1 ? '' : 's'} waiting for review
      </Text>
      {pending.data.map((event) => (
        <Card key={event.id} style={{ marginBottom: 12 }}>
          <Pressable onPress={() => router.push(`/event/${event.id}`)}>
            <Text size={16} weight="semibold">
              {event.title}
            </Text>
            <Text size={13} tone="muted" style={{ marginTop: 4 }}>
              {fmtDateTime(event.startsAt)} · {event.location.venue}, {event.location.city}
            </Text>
            <Text size={13} tone="text2" style={{ marginTop: 6 }}>
              {event.organizer.name} · {event.organizer.email}
            </Text>
            <Text size={13} tone="text2" style={{ marginTop: 6 }} numberOfLines={3}>
              {event.description}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {event.tiers.map((tier) => (
                <Badge key={tier.id} tone="neutral">
                  {tier.name} · {fmtMoney(tier.price)} × {tier.capacity}
                </Badge>
              ))}
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <Button label="Approve" variant="success" icon="check" loading={approve.isPending} onPress={() => doApprove(event)} style={{ flex: 1 }} />
            <Button label="Reject" variant="danger" icon="x" onPress={() => { setRejecting(event); setReason(''); }} style={{ flex: 1 }} />
          </View>
        </Card>
      ))}

      <Sheet visible={rejecting !== null} title="Reject event" onClose={() => setRejecting(null)}>
        <Text size={14} tone="muted" style={{ marginBottom: 12, lineHeight: 20 }}>
          The organiser will see this reason on the event.
        </Text>
        <Field value={reason} onChangeText={setReason} placeholder="What needs to change?" multiline autoFocus />
        {error ? (
          <Text size={13} tone="rose" style={{ marginTop: 8 }}>
            {error}
          </Text>
        ) : null}
        <Button label="Reject event" variant="danger" loading={reject.isPending} onPress={doReject} style={{ marginTop: 14 }} />
      </Sheet>
    </View>
  );
}

/* ---------------------------------- Users ---------------------------------- */

function Users({ selfId }: { selfId: string }) {
  const [q, setQ] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [rolePicker, setRolePicker] = useState<User | null>(null);
  const [toggling, setToggling] = useState<User | null>(null);
  const users = useAdminUsers({ q: submitted, role, page });
  const changeRole = useChangeUserRole();
  const toggleActive = useToggleUserActive();
  const { show } = useToast();

  const run = async (fn: () => Promise<unknown>, okMessage: string) => {
    try {
      await fn();
      show(okMessage, 'green');
    } catch (err) {
      show(errorMessage(err), 'rose');
    }
  };

  return (
    <View>
      <Field
        value={q}
        onChangeText={setQ}
        placeholder="Search name or email"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={() => { setPage(1); setSubmitted(q.trim()); }}
      />
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        {(['', 'user', 'organizer', 'admin'] as const).map((value) => (
          <Pressable key={value || 'all'} onPress={() => { setRole(value); setPage(1); }} style={[styles.pill, role === value && styles.pillActive]}>
            <Text size={13} weight={role === value ? 'semibold' : 'regular'} style={{ color: role === value ? '#fff' : theme.text2 }}>
              {value === '' ? 'All' : value}
            </Text>
          </Pressable>
        ))}
      </View>

      {users.isPending ? (
        <Spinner />
      ) : users.isError ? (
        <ErrorState message={errorMessage(users.error)} onRetry={() => users.refetch()} />
      ) : users.data.items.length === 0 ? (
        <EmptyState icon="users" title="No users found" />
      ) : (
        users.data.items.map((item) => (
          <Card key={item.id} style={{ marginBottom: 10, opacity: item.isActive ? 1 : 0.6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text size={15} weight="semibold">
                  {item.name}
                  {item.id === selfId ? ' (you)' : ''}
                </Text>
                <Text size={13} tone="muted">
                  {item.email}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                  <Badge tone={ROLE_TONE[item.role]}>{item.role}</Badge>
                  <Badge tone={item.isActive ? 'green' : 'rose'}>{item.isActive ? 'active' : 'disabled'}</Badge>
                </View>
              </View>
              <Text size={11.5} tone="faint">
                Joined {fmtDate(item.createdAt)}
              </Text>
            </View>
            {item.id !== selfId && (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <Button label="Change role" size="sm" variant="secondary" onPress={() => setRolePicker(item)} style={{ flex: 1 }} />
                <Button
                  label={item.isActive ? 'Disable' : 'Enable'}
                  size="sm"
                  variant={item.isActive ? 'danger' : 'success'}
                  onPress={() => setToggling(item)}
                  style={{ flex: 1 }}
                />
              </View>
            )}
          </Card>
        ))
      )}

      {users.data && (
        <Pager page={page} pages={users.data.meta.pages} onPage={setPage} disabled={users.isFetching} />
      )}

      <ChoiceSheet
        visible={rolePicker !== null}
        title="Role"
        options={[
          { value: 'user', label: 'User' },
          { value: 'organizer', label: 'Organizer' },
          { value: 'admin', label: 'Admin' },
        ]}
        value={rolePicker?.role ?? 'user'}
        onSelect={(value: Role) => {
          if (rolePicker) run(() => changeRole.mutateAsync({ id: rolePicker.id, role: value }), `${rolePicker.name} is now ${value === 'user' ? 'a user' : `an ${value}`}`);
          setRolePicker(null);
        }}
        onClose={() => setRolePicker(null)}
      />

      <ConfirmToggle
        user={toggling}
        loading={toggleActive.isPending}
        onCancel={() => setToggling(null)}
        onConfirm={() => {
          if (toggling) run(() => toggleActive.mutateAsync({ id: toggling.id, isActive: !toggling.isActive }), toggling.isActive ? 'Account disabled' : 'Account enabled');
          setToggling(null);
        }}
      />
    </View>
  );
}

function ConfirmToggle({ user, loading, onCancel, onConfirm }: { user: User | null; loading: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Sheet visible={user !== null} title={user?.isActive ? 'Disable account?' : 'Enable account'} onClose={onCancel}>
      <Text size={14} tone="muted" style={{ lineHeight: 20 }}>
        {user?.isActive
          ? `${user?.name ?? 'This user'} will be signed out and blocked from signing in until re-enabled.`
          : `${user?.name ?? 'This user'} will be able to sign in again.`}
      </Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <Button label="Cancel" variant="ghost" onPress={onCancel} style={{ flex: 1 }} />
        <Button label={user?.isActive ? 'Disable' : 'Enable'} variant={user?.isActive ? 'danger' : 'success'} loading={loading} onPress={onConfirm} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}

/* ---------------------------------- Audit ---------------------------------- */

function AuditLogView() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const logs = useAuditLogs({ action, page });

  return (
    <View>
      <Field
        value={action}
        onChangeText={(text) => { setAction(text.trim()); setPage(1); }}
        placeholder="Filter by action (e.g. booking.paid)"
        autoCapitalize="none"
        autoCorrect={false}
        hint="Every privileged or money-moving action is recorded here."
      />
      {logs.isPending ? (
        <Spinner />
      ) : logs.isError ? (
        <ErrorState message={errorMessage(logs.error)} onRetry={() => logs.refetch()} />
      ) : logs.data.items.length === 0 ? (
        <EmptyState icon="file-text" title="No entries" />
      ) : (
        <Card style={{ marginTop: 12, paddingVertical: 4 }}>
          {logs.data.items.map((log) => (
            <AuditRow key={log.id} log={log} />
          ))}
        </Card>
      )}
      {logs.data && <Pager page={page} pages={logs.data.meta.pages} onPage={setPage} disabled={logs.isFetching} />}
    </View>
  );
}

function AuditRow({ log }: { log: AuditLog }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen((v) => !v)} style={{ paddingVertical: 12, paddingHorizontal: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text size={13} weight="semibold" mono tone="brandLight" style={{ flex: 1 }} numberOfLines={1}>
          {log.action}
        </Text>
        <Text size={11.5} tone="faint">
          {fmtDateTime(log.createdAt)}
        </Text>
      </View>
      <Text size={13} tone="text2" style={{ marginTop: 4 }}>
        {log.actorLabel} · {log.entityType}
      </Text>
      {open && log.meta && (
        <Text size={12} tone="muted" mono style={{ marginTop: 8, lineHeight: 18 }}>
          {JSON.stringify(log.meta, null, 1)}
        </Text>
      )}
      {!open && log.meta && (
        <Text size={12} tone="faint" style={{ marginTop: 4 }} numberOfLines={1}>
          Tap to view details
        </Text>
      )}
    </Pressable>
  );
}

/* ----------------------------------- Mail ---------------------------------- */

function MailOutbox() {
  const [page, setPage] = useState(1);
  const [openMail, setOpenMail] = useState<Mail | null>(null);
  const mails = useMailOutbox(page);

  return (
    <View>
      <Text size={13} tone="muted" style={{ marginBottom: 12, lineHeight: 19 }}>
        Every email the platform queued, from welcome notes to booking confirmations.
      </Text>
      {mails.isPending ? (
        <Spinner />
      ) : mails.isError ? (
        <ErrorState message={errorMessage(mails.error)} onRetry={() => mails.refetch()} />
      ) : mails.data.items.length === 0 ? (
        <EmptyState icon="mail" title="No mail sent yet" />
      ) : (
        mails.data.items.map((mail) => (
          <Card key={mail.id} onPress={() => setOpenMail(mail)} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="mail" size={18} color={mail.status === 'failed' ? theme.rose : theme.brandLight} />
              <View style={{ flex: 1 }}>
                <Text size={14.5} weight="semibold" numberOfLines={1}>
                  {mail.subject}
                </Text>
                <Text size={12.5} tone="muted" numberOfLines={1}>
                  {mail.toEmail}
                </Text>
              </View>
              <Badge tone={mail.status === 'sent' ? 'green' : mail.status === 'failed' ? 'rose' : 'amber'}>{mail.status}</Badge>
            </View>
            <Text size={11.5} tone="faint" style={{ marginTop: 8 }}>
              {mail.template} · {fmtDateTime(mail.createdAt)}
            </Text>
          </Card>
        ))
      )}
      {mails.data && <Pager page={page} pages={mails.data.meta.pages} onPage={setPage} disabled={mails.isFetching} />}

      <Sheet visible={openMail !== null} title={openMail?.subject ?? ''} onClose={() => setOpenMail(null)}>
        <Text size={13} tone="muted">
          To {openMail?.toEmail}
        </Text>
        <Text size={14} tone="text2" style={{ marginTop: 12, lineHeight: 21 }}>
          {openMail?.body}
        </Text>
      </Sheet>
    </View>
  );
}

/* --------------------------------- Shared ---------------------------------- */

function Pager({ page, pages, onPage, disabled }: { page: number; pages: number; onPage: (page: number) => void; disabled: boolean }) {
  if (pages <= 1) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
      <Button label="Previous" variant="secondary" size="sm" icon="chevron-left" disabled={disabled || page <= 1} onPress={() => onPage(page - 1)} />
      <Text size={13} tone="muted">
        Page {page} of {pages}
      </Text>
      <Button
        label="Next"
        variant="secondary"
        size="sm"
        disabled={disabled || page >= pages}
        onPress={() => onPage(page + 1)}
      />
    </View>
  );
}

function shortDay(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : `${date.getMonth() + 1}/${date.getDate()}`;
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
  pillActive: { backgroundColor: theme.brand, borderColor: theme.brand },
});
