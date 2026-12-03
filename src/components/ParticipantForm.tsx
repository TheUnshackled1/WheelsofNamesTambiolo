import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { ThemedButton } from '@/components/ThemedButton';
import { ThemedInput } from '@/components/ThemedInput';
import { formatDateTime, toTitleCase, validateParticipant } from '@/lib/format';
import { colors, fonts, radius } from '@/theme/colors';
import type { Participant } from '@/types';

interface Props {
  editing: Participant | null;
  onSubmit: (fullName: string, age: number) => Promise<void>;
  onCancelEdit: () => void;
}

export function ParticipantForm({ editing, onSubmit, onCancelEdit }: Props) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [errors, setErrors] = useState<{ fullName?: string; age?: string }>({});
  const [busy, setBusy] = useState(false);
  const [underAgeModal, setUnderAgeModal] = useState(false);
  const [now, setNow] = useState(() => new Date().toISOString());
  const nameRef = useRef<TextInputInstance>(null);
  const ageRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (editing) {
      setName(editing.fullName);
      setAge(String(editing.age));
      setErrors({});
      nameRef.current?.focus();
    }
  }, [editing]);

  // Live clock preview of the timestamp that will be recorded.
  useEffect(() => {
    const t = setInterval(() => setNow(new Date().toISOString()), 1000);
    return () => clearInterval(t);
  }, []);

  const submit = async () => {
    const v = validateParticipant(name, age);
    setErrors(v.errors);
    if (v.underAge) {
      setUnderAgeModal(true);
      return;
    }
    if (!v.ok) return;
    setBusy(true);
    try {
      await onSubmit(v.fullName, v.age);
      setName('');
      setAge('');
      nameRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    setName('');
    setAge('');
    setErrors({});
    onCancelEdit();
  };

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{editing ? `Edit participant #${editing.number}` : 'Add a participant'}</Text>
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
            maxLength={80}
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
      <View style={styles.footer}>
        <Text style={styles.stamp}>
          {editing ? `Added: ${formatDateTime(editing.addedAt)}` : `Time added: ${formatDateTime(now)}`}
        </Text>
        <View style={styles.actions}>
          {editing ? <ThemedButton label="Cancel" variant="ghost" onPress={cancel} /> : null}
          <ThemedButton label={editing ? 'Save changes' : '+ Add person'} variant="gold" onPress={submit} loading={busy} />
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
  heading: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 18, letterSpacing: 1, textAlign: 'center' },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  nameField: { flexGrow: 3, flexBasis: 240 },
  ageField: { flexGrow: 1, flexBasis: 90 },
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
});
