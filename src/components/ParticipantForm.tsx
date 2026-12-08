import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { ThemedButton } from '@/components/ThemedButton';
import { ThemedInput } from '@/components/ThemedInput';
import { formatDateTime, toTitleCase, validateParticipant } from '@/lib/format';
import { findSimilarParticipants, type SimilarCandidate } from '@/lib/tableQuery';
import { colors, fonts, radius } from '@/theme/colors';
import type { Participant, ParticipantCategory } from '@/types';

interface Props {
  editing: Participant | null;
  existingRecords?: SimilarCandidate[];
  onSubmit: (fullName: string, age: number, category: ParticipantCategory) => Promise<void>;
  onCancelEdit: () => void;
}

export function ParticipantForm({ editing, existingRecords = [], onSubmit, onCancelEdit }: Props) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [category, setCategory] = useState<ParticipantCategory | null>(null);
  const [errors, setErrors] = useState<{ fullName?: string; age?: string; category?: string }>({});
  const [busy, setBusy] = useState(false);
  const [underAgeModal, setUnderAgeModal] = useState(false);
  const [duplicateState, setDuplicateState] = useState<{
    pending: { fullName: string; age: number; category: ParticipantCategory };
    matches: SimilarCandidate[];
  } | null>(null);
  const [now, setNow] = useState(() => new Date().toISOString());
  const nameRef = useRef<TextInputInstance>(null);
  const ageRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (editing) {
      setName(editing.fullName);
      setAge(String(editing.age));
      setCategory(editing.category);
      setErrors({});
      nameRef.current?.focus();
    }
  }, [editing]);

  // Live clock preview of the timestamp that will be recorded.
  useEffect(() => {
    const t = setInterval(() => setNow(new Date().toISOString()), 1000);
    return () => clearInterval(t);
  }, []);

  const performSave = async (fullName: string, parsedAge: number, cat: ParticipantCategory) => {
    setBusy(true);
    try {
      await onSubmit(fullName, parsedAge, cat);
      setName('');
      setAge('');
      setCategory(null);
      nameRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    const v = validateParticipant(name, age, category);
    setErrors(v.errors);
    if (v.underAge) {
      setUnderAgeModal(true);
      return;
    }
    if (!v.ok || !v.category) return;

    const matches = findSimilarParticipants(v.fullName, existingRecords, editing?.id);
    if (matches.length > 0) {
      setDuplicateState({
        pending: { fullName: v.fullName, age: v.age, category: v.category },
        matches,
      });
      return;
    }

    await performSave(v.fullName, v.age, v.category);
  };

  const cancel = () => {
    setName('');
    setAge('');
    setCategory(null);
    setErrors({});
    onCancelEdit();
  };

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{editing ? `EDIT PARTICIPANT #${editing.number}` : 'REGISTRATION'}</Text>
      <View style={styles.fields}>
        <View style={styles.nameField}>
          <ThemedInput
            ref={nameRef}
            label="Full name"
            placeholder="e.g. Juan Dela Cruz"
            value={name}
            onChangeText={(t) => setName(toTitleCase(t))}
            error={errors.fullName}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => ageRef.current?.focus()}
            maxLength={30}
          />
        </View>
        <View style={styles.ageField}>
          <ThemedInput
            ref={ageRef}
            label="Age"
            placeholder="13–99"
            value={age}
            onChangeText={(t) => setAge(t.replace(/[^0-9]/g, '').slice(0, 2))}
            error={errors.age}
            keyboardType="number-pad"
            returnKeyType="done"
            onSubmitEditing={submit}
            maxLength={2}
          />
        </View>
      </View>

      <View style={styles.categoryWrap}>
        <Text style={styles.catLabel}>Category</Text>
        <View style={styles.checkRow}>
          {(['Member', 'Visitor'] as const).map((opt) => {
            const checked = category === opt;
            return (
              <Pressable
                key={opt}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                onPress={() => {
                  setCategory(opt);
                  if (errors.category) setErrors((e) => ({ ...e, category: undefined }));
                }}
                style={[styles.checkCard, checked && styles.checkCardActive]}
              >
                <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                  {checked ? <Text style={styles.checkmark}>✓</Text> : null}
                </View>
                <Text style={[styles.checkTitle, checked && styles.checkTitleActive]}>{opt}</Text>
              </Pressable>
            );
          })}
        </View>
        {errors.category ? <Text style={styles.catError}>{errors.category}</Text> : null}
      </View>
      <View style={styles.footer}>
        <Text style={styles.stamp}>
          {editing ? `Added: ${formatDateTime(editing.addedAt)}` : `Time added: ${formatDateTime(now)}`}
        </Text>
        <View style={styles.actions}>
          {editing ? <ThemedButton label="Cancel" variant="ghost" onPress={cancel} /> : null}
          <ThemedButton label={editing ? 'Save changes' : '+ Register'} variant="gold" onPress={submit} loading={busy} />
        </View>
      </View>

      <Modal visible={underAgeModal} transparent animationType="fade" onRequestClose={() => setUnderAgeModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalIcon}>⚠️</Text>
            <Text style={styles.modalTitle}>Age Not Accepted</Text>
            <Text style={styles.modalText}>
              Participants aged 12 and below are not accepted. Please enter an age between 13 and 99.
            </Text>
            <ThemedButton
              label="OK"
              variant="gold"
              onPress={() => {
                setUnderAgeModal(false);
                ageRef.current?.focus();
              }}
              style={{ minWidth: 120 }}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(duplicateState)}
        transparent
        animationType="fade"
        onRequestClose={() => setDuplicateState(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 420 }]}>
            <Text style={styles.modalIcon}>⚠️</Text>
            <Text style={styles.modalTitle}>Similar Name Registered</Text>
            <Text style={styles.modalText}>
              <Text style={{ fontWeight: '700', color: colors.gold }}>{duplicateState?.pending.fullName}</Text> matches someone already in the list. Are they the same participant?
            </Text>

            <ScrollView style={styles.matchList} contentContainerStyle={{ gap: 6 }}>
              {duplicateState?.matches.map((m) => (
                <View key={`${m.id}-${m.isWinner ? 'w' : 'p'}`} style={styles.matchRow}>
                  <Text style={styles.matchName}>{m.fullName}</Text>
                  <Text style={styles.matchMeta}>
                    Age {m.age} · {m.category}{m.isWinner ? ' · 🏆 Winner' : ''}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.dupActions}>
              <ThemedButton
                label="Don't Register"
                variant="secondary"
                size="sm"
                onPress={() => setDuplicateState(null)}
                style={{ flex: 1 }}
              />
              <ThemedButton
                label="Register (Not the Same)"
                variant="gold"
                size="sm"
                loading={busy}
                onPress={async () => {
                  const p = duplicateState?.pending;
                  setDuplicateState(null);
                  if (p) await performSave(p.fullName, p.age, p.category);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(43,37,33,0.82)',
    borderColor: 'rgba(232,149,74,0.25)',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 18,
    gap: 14,
  },
  heading: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 18, fontWeight: '700', letterSpacing: 1, textAlign: 'center' },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  nameField: { flexGrow: 3, flexBasis: 240 },
  ageField: { flexGrow: 1, flexBasis: 90 },
  categoryWrap: { gap: 8 },
  catLabel: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  checkRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  checkCard: {
    flexGrow: 1,
    flexBasis: 140,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(30,26,23,0.75)',
    borderColor: colors.smoke,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  checkCardActive: {
    borderColor: colors.amber,
    backgroundColor: 'rgba(232,149,74,0.14)',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.smokeLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30,26,23,0.8)',
  },
  checkboxChecked: {
    backgroundColor: colors.amber,
    borderColor: colors.gold,
  },
  checkmark: {
    color: colors.bgDeep,
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 16,
  },
  checkTitle: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14, fontWeight: '700' },
  checkTitleActive: { color: colors.gold },
  checkSub: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 11, marginTop: 1 },
  catError: { color: '#E58B7F', fontFamily: fonts.sans, fontSize: 12 },
  footer: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  stamp: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 13, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.amber,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  modalIcon: { fontSize: 32 },
  modalTitle: { color: colors.gold, fontFamily: fonts.serif, fontSize: 20, textAlign: 'center' },
  modalText: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  matchList: { width: '100%', maxHeight: 150 },
  matchRow: {
    backgroundColor: 'rgba(30,26,23,0.75)',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(232,149,74,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  matchName: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14, fontWeight: '700' },
  matchMeta: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 12, marginTop: 2 },
  dupActions: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 4 },
});
