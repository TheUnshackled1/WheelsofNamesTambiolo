import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '@/components/Background';
import { Navbar } from '@/components/Navbar';
import { ParticipantForm } from '@/components/ParticipantForm';
import { ParticipantTable } from '@/components/ParticipantTable';
import { ThemedButton } from '@/components/ThemedButton';
import { WinnersModal } from '@/components/WinnersModal';
import { confirmAction } from '@/lib/confirm';
import { useRaffleStore } from '@/store/useRaffleStore';
import { colors, fonts, radius } from '@/theme/colors';
import type { Participant } from '@/types';

export default function ParticipantsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isSidebar = width >= 768;
  const participants = useRaffleStore((s) => s.participants);
  const winners = useRaffleStore((s) => s.winners);
  const error = useRaffleStore((s) => s.error);
  const addParticipant = useRaffleStore((s) => s.addParticipant);
  const editParticipant = useRaffleStore((s) => s.editParticipant);
  const removeParticipant = useRaffleStore((s) => s.removeParticipant);
  const clearParticipants = useRaffleStore((s) => s.clearParticipants);

  const [editing, setEditing] = useState<Participant | null>(null);
  const [showWinners, setShowWinners] = useState(false);

  const onSubmit = async (fullName: string, age: number) => {
    if (editing) {
      await editParticipant(editing.id, fullName, age);
      setEditing(null);
    } else {
      await addParticipant(fullName, age);
    }
  };

  const onDelete = async (p: Participant) => {
    if (await confirmAction('Remove participant?', `Remove #${p.number} ${p.fullName} from the tambiolo?`, 'Remove')) {
      if (editing?.id === p.id) setEditing(null);
      await removeParticipant(p.id);
    }
  };

  const onClearAll = async () => {
    if (await confirmAction('Clear all participants?', 'Everyone will be removed from the tambiolo.', 'Clear all')) {
      setEditing(null);
      await clearParticipants();
    }
  };

  const canDraw = participants.length >= 1;

  return (
    <Background>
      <View style={[styles.shell, isSidebar && styles.shellRow]}>
        <Navbar onOpenWinners={() => setShowWinners(true)} />
        <View style={styles.main}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              contentContainerStyle={[styles.scroll, { paddingTop: 18, paddingBottom: insets.bottom + 110 }]}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.container}>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <ParticipantForm editing={editing} onSubmit={onSubmit} onCancelEdit={() => setEditing(null)} />

            <View style={styles.tableHeader}>
              <Text style={styles.sectionTitle}>Participants in the tambiolo</Text>
              <Text style={styles.count}>{participants.length}</Text>
            </View>

            <ParticipantTable participants={participants} editingId={editing?.id ?? null} onEdit={setEditing} onDelete={onDelete} />

            {participants.length > 0 ? (
              <ThemedButton label="Clear all" variant="danger" size="sm" onPress={onClearAll} style={{ alignSelf: 'flex-start' }} />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
            <View style={styles.bottomInner}>
              <Text style={styles.bottomText}>
                {canDraw ? `${participants.length} ball${participants.length === 1 ? '' : 's'} ready to spin` : 'Add at least one person to spin'}
              </Text>
              <ThemedButton label="Open Tambiolo  →" variant="gold" disabled={!canDraw} onPress={() => router.push('/draw')} />
            </View>
          </View>
        </View>
      </View>

      <WinnersModal visible={showWinners} onClose={() => setShowWinners(false)} />
    </Background>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  shellRow: { flexDirection: 'row' },
  main: { flex: 1, position: 'relative' },
  scroll: { paddingHorizontal: 16 },
  container: { width: '100%', maxWidth: 920, alignSelf: 'center', gap: 18 },
  tableHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  sectionTitle: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 18, letterSpacing: 1 },
  count: {
    color: colors.bgDeep,
    backgroundColor: colors.gold,
    fontFamily: fonts.sans,
    fontWeight: '800',
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  errorBox: { backgroundColor: 'rgba(194,72,58,0.18)', borderColor: colors.danger, borderWidth: 1, borderRadius: radius.md, padding: 12 },
  errorText: { color: '#F2B5AC', fontFamily: fonts.sans, fontSize: 13 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 14,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(30,26,23,0.92)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(232,149,74,0.25)',
  },
  bottomInner: { width: '100%', maxWidth: 920, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  bottomText: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 14, flexShrink: 1 },
});
