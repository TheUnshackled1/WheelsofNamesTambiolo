import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '@/components/Background';
import { Navbar } from '@/components/Navbar';
import { Pagination } from '@/components/Pagination';
import { ParticipantForm } from '@/components/ParticipantForm';
import { ParticipantTable } from '@/components/ParticipantTable';
import { SearchInput } from '@/components/SearchInput';
import { ThemedButton } from '@/components/ThemedButton';
import { WinnersModal } from '@/components/WinnersModal';
import { confirmAction } from '@/lib/confirm';
import { filterRecords, paginateItems, type SimilarCandidate } from '@/lib/tableQuery';
import { useRaffleStore } from '@/store/useRaffleStore';
import { colors, fonts, radius } from '@/theme/colors';
import type { Participant, ParticipantCategory } from '@/types';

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
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showWinners, setShowWinners] = useState(false);

  const numbered = useMemo(
    () => participants.map((p, idx) => ({ ...p, number: idx + 1 })),
    [participants],
  );

  const existingRecords = useMemo<SimilarCandidate[]>(
    () => [
      ...numbered.map((p) => ({ id: p.id, fullName: p.fullName, age: p.age, category: p.category })),
      ...winners.map((w) => ({ id: w.id, fullName: w.fullName, age: w.age, category: w.category, isWinner: true })),
    ],
    [numbered, winners],
  );

  const filtered = useMemo(() => filterRecords(numbered, search), [numbered, search]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const { pageItems: paged, safePage } = useMemo(() => paginateItems(filtered, page, 20), [filtered, page]);

  const onSubmit = async (fullName: string, age: number, category: ParticipantCategory) => {
    if (editing) {
      await editParticipant(editing.id, fullName, age, category);
      setEditing(null);
    } else {
      await addParticipant(fullName, age, category);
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

  return (
    <Background>
      <View style={[styles.shell, isSidebar && styles.shellRow]}>
        <Navbar onOpenWinners={() => setShowWinners(true)} />
        <View style={styles.main}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              contentContainerStyle={[styles.scroll, { paddingTop: 18, paddingBottom: insets.bottom + 32 }]}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.container}>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <ParticipantForm
              editing={editing}
              existingRecords={existingRecords}
              onSubmit={onSubmit}
              onCancelEdit={() => setEditing(null)}
            />

            <View style={styles.tableHeader}>
              <Text style={styles.sectionTitle}>REGISTERED PARTICIPANTS</Text>
              <Text style={styles.count}>{filtered.length}</Text>
            </View>

            <SearchInput value={search} onChangeText={setSearch} />

            <ParticipantTable
              participants={paged}
              editingId={editing?.id ?? null}
              isSearching={search.trim().length > 0}
              onEdit={setEditing}
              onDelete={onDelete}
            />

            <Pagination page={safePage} totalItems={filtered.length} pageSize={20} onPageChange={setPage} />

            {participants.length > 0 ? (
              <ThemedButton label="Clear all" variant="danger" size="sm" onPress={onClearAll} style={{ alignSelf: 'flex-start' }} />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  scroll: { paddingHorizontal: 16, flexGrow: 1, justifyContent: 'center' },
  container: { width: '100%', maxWidth: 920, alignSelf: 'center', gap: 18 },
  tableHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 4 },
  sectionTitle: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 18, fontWeight: '700', letterSpacing: 1 },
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
});
