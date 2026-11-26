import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { useRequireAuth } from '../../src/auth/useRequireAuth';
import { ApiError, errorMessage } from '../../src/api/client';
import { useCreateEvent, useEvent, useUpdateEvent } from '../../src/api/hooks';
import { theme } from '../../src/theme';
import { EVENT_CATEGORIES, type EventCategory, type EventPayload, type TierInput } from '../../src/api/types';
import { Icon } from '../../src/components/Icon';
import { Button, ChoiceSheet, DateField, ErrorState, Field, Screen, Spinner, Text, useToast } from '../../src/components/ui';

interface FormState {
  title: string;
  category: EventCategory;
  venue: string;
  city: string;
  startsAt: Date | null;
  endsAt: Date | null;
  description: string;
  images: string[];
  tiers: TierInput[];
}

const emptyForm = (start: Date, end: Date): FormState => ({
  title: '',
  category: 'Music',
  venue: '',
  city: '',
  startsAt: start,
  endsAt: end,
  description: '',
  images: [''],
  tiers: [{ name: 'General', price: '25', capacity: '100' }],
});

const dayAfter = (base: Date) => new Date(base.getTime() + 86_400_000);

export default function EventFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const status = useRequireAuth('/organizer');
  const { user } = useAuth();
  const { show } = useToast();
  const existing = useEvent(id ?? '');
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const editing = Boolean(id);

  const [form, setForm] = useState<FormState>(() => emptyForm(new Date(dayAfter(new Date()).setHours(19, 0, 0, 0)), new Date(dayAfter(new Date()).setHours(22, 0, 0, 0))));
  const [formError, setFormError] = useState('');
  const [categoryOpen, setCategoryOpen] = useState(false);
  const event = editing ? existing.data : undefined;
  const canEdit = Boolean(event && event.isOwner) || user?.role === 'admin';
  const loadedForm = event ? {
    title: event.title,
    category: event.category,
    venue: event.location.venue,
    city: event.location.city,
    startsAt: new Date(event.startsAt),
    endsAt: new Date(event.endsAt),
    description: event.description,
    images: event.images.length ? event.images : [''],
    tiers: event.tiers.map((tier) => ({ id: tier.id, name: tier.name, price: String(tier.price), capacity: String(tier.capacity) })),
  } : null;

  const patch = (changes: Partial<FormState>) => setForm((prev) => ({ ...prev, ...changes }));
  const patchTier = (index: number, changes: Partial<TierInput>) =>
    patch({ tiers: form.tiers.map((tier, i) => (i === index ? { ...tier, ...changes } : tier)) });
  const patchImage = (index: number, value: string) =>
    patch({ images: form.images.map((url, i) => (i === index ? value : url)) });

  const payload = (): EventPayload => ({
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    venue: form.venue.trim(),
    city: form.city.trim(),
    startsAt: form.startsAt!,
    endsAt: form.endsAt!,
    images: form.images.map((url) => url.trim()).filter(Boolean),
    tiers: form.tiers.map((tier) => ({
      id: tier.id,
      name: tier.name.trim(),
      price: Number(tier.price),
      capacity: Number(tier.capacity),
    })),
    submit: true,
  });

  const save = async (submit: boolean) => {
    const body = payload();
    const invalidTier = body.tiers.find((t) => t.name.length < 2 || Number.isNaN(t.price) || Number.isNaN(t.capacity) || t.capacity < 1);
    if (body.title.length < 3) return setFormError('Title must be at least 3 characters');
    if (body.description.length < 20) return setFormError('Description must be at least 20 characters');
    if (body.venue.length < 2 || body.city.length < 2) return setFormError('Enter a venue and city');
    if (!form.startsAt || !form.endsAt) return setFormError('Pick a start and end time');
    if (body.endsAt <= body.startsAt) return setFormError('End time must be after the start time');
    if (invalidTier) return setFormError('Each tier needs a name, a price and a capacity of at least 1');
    setFormError('');

    try {
      if (editing && id) {
        await update.mutateAsync({ id, body: { ...body, submit } });
        show(submit ? 'Event submitted for review' : 'Draft saved', 'green');
      } else {
        await create.mutateAsync({ ...body, submit });
        show(submit ? 'Event created and submitted for review' : 'Draft saved', 'green');
      }
      router.back();
    } catch (err) {
      setFormError(
        err instanceof ApiError && Array.isArray(err.details) && err.details[0]?.message
          ? String(err.details[0].message)
          : errorMessage(err),
      );
    }
  };

  if (editing && status === 'authed' && existing.isPending) {
    return (
      <Screen>
        <Spinner />
      </Screen>
    );
  }
  if (editing && existing.isError) {
    return (
      <Screen>
        <ErrorState message={errorMessage(existing.error, "Couldn't load this event.")} onRetry={() => existing.refetch()} />
      </Screen>
    );
  }
  if (editing && loadedForm && !form.title && !form.description) {
    setForm(loadedForm);
  }

  const busy = create.isPending || update.isPending;

  return (
    <Screen keyboard contentStyle={{ paddingTop: 16 }}>
      {editing && !canEdit ? (
        <ErrorState message="You can only edit events you organise." />
      ) : (
        <View style={{ gap: 16 }}>
          <Text size={13} tone="muted">
            {editing ? 'Editing' : 'New event'} · submitted events go to an admin for approval before they go live.
          </Text>

          <Field label="Title" value={form.title} onChangeText={(text) => patch({ title: text })} placeholder="e.g. Indie Night Live" maxLength={140} />

          <Pressable onPress={() => setCategoryOpen(true)}>
            <Text size={13} weight="medium" tone="text2" style={{ marginBottom: 7 }}>
              Category
            </Text>
            <View style={styles.picker}>
              <Text size={15}>{form.category}</Text>
              <Icon name="chevron-down" size={18} color={theme.muted} />
            </View>
          </Pressable>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Field label="Venue" value={form.venue} onChangeText={(text) => patch({ venue: text })} placeholder="The Blue Room" style={{ flex: 1 }} />
            <Field label="City" value={form.city} onChangeText={(text) => patch({ city: text })} placeholder="Hyderabad" style={{ flex: 1 }} />
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <DateField label="Starts" value={form.startsAt} onChange={(date) => patch({ startsAt: date })} />
            </View>
            <View style={{ flex: 1 }}>
              <DateField label="Ends" value={form.endsAt} onChange={(date) => patch({ endsAt: date })} minimumDate={form.startsAt ?? undefined} />
            </View>
          </View>

          <Field
            label="Description"
            value={form.description}
            onChangeText={(text) => patch({ description: text })}
            placeholder="What should attendees expect?"
            multiline
            maxLength={5000}
            hint={`${form.description.length} / 5000`}
          />

          <View>
            <Text size={13} weight="medium" tone="text2" style={{ marginBottom: 7 }}>
              Images
            </Text>
            {form.images.map((url, index) => (
              <View key={index} style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <Field
                  value={url}
                  onChangeText={(text) => patchImage(index, text)}
                  placeholder="https://…/poster.jpg"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  style={{ flex: 1 }}
                />
                <Button label="Remove" variant="ghost" size="sm" disabled={form.images.length === 1} onPress={() => patch({ images: form.images.filter((_, i) => i !== index) })} />
              </View>
            ))}
            {form.images.length < 5 && (
              <Button label="Add image URL" variant="ghost" size="sm" icon="plus" onPress={() => patch({ images: [...form.images, ''] })} />
            )}
          </View>

          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text size={13} weight="medium" tone="text2" style={{ flex: 1 }}>
                Ticket tiers
              </Text>
              <Button label="Add tier" variant="ghost" size="sm" icon="plus" disabled={form.tiers.length >= 6} onPress={() => patch({ tiers: [...form.tiers, { name: '', price: '', capacity: '' }] })} />
            </View>
            {form.tiers.map((tier, index) => (
              <View key={tier.id ?? `new-${index}`} style={styles.tierBox}>
                <Field value={tier.name} onChangeText={(text) => patchTier(index, { name: text })} placeholder="Tier name (e.g. VIP)" style={{ marginBottom: 8 }} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Field value={tier.price} onChangeText={(text) => patchTier(index, { price: text })} placeholder="Price" keyboardType="decimal-pad" style={{ flex: 1 }} />
                  <Field value={tier.capacity} onChangeText={(text) => patchTier(index, { capacity: text })} placeholder="Seats" keyboardType="number-pad" style={{ flex: 1 }} />
                  <Button label="Delete" variant="ghost" size="sm" disabled={form.tiers.length === 1} onPress={() => patch({ tiers: form.tiers.filter((_, i) => i !== index) })} />
                </View>
              </View>
            ))}
          </View>

          {formError ? (
            <Text size={13.5} tone="rose">
              {formError}
            </Text>
          ) : null}

          <Button label={editing ? 'Save changes' : 'Submit for review'} size="lg" loading={busy} onPress={() => save(true)} />
          <Button label="Save as draft" variant="secondary" disabled={busy} onPress={() => save(false)} />
        </View>
      )}

      <ChoiceSheet
        visible={categoryOpen}
        title="Category"
        options={EVENT_CATEGORIES.map((category) => ({ value: category, label: category }))}
        value={form.category}
        onSelect={(category) => patch({ category })}
        onClose={() => setCategoryOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.surface2,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: theme.radius,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  tierBox: { marginTop: 10, padding: 12, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.surface },
});
