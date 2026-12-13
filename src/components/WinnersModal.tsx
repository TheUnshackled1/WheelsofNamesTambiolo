import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Pagination } from '@/components/Pagination';
import { SearchInput } from '@/components/SearchInput';
import { ThemedButton } from '@/components/ThemedButton';
import { formatDateTime } from '@/lib/format';
import { filterRecords, paginateItems } from '@/lib/tableQuery';
import { useRaffleStore } from '@/store/useRaffleStore';
import { ballColorFor, colors, fonts, radius } from '@/theme/colors';

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export function WinnersModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const narrow = width < 520;
  const isWide = width >= 768;

  const winners = useRaffleStore((s) => s.winners);
  const restoreWinner = useRaffleStore((s) => s.restoreWinner);
  const clearWinners = useRaffleStore((s) => s.clearWinners);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [confirmClear, setConfirmClear] = useState(false);

  const scale = useRef(new Animated.Value(0.92)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      setConfirmClear(false);
      setSearch('');
      setPage(1);
      return;
    }
    scale.setValue(0.92);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [visible, scale, opacity]);

  const ranked = useMemo(() => winners.map((w, idx) => ({ ...w, rank: idx + 1 })), [winners]);

  const filtered = useMemo(() => filterRecords(ranked, search, true), [ranked, search]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const { pageItems: paged, safePage } = useMemo(() => paginateItems(filtered, page, 20), [filtered, page]);

  const handleConfirmClear = async () => {
    setConfirmClear(false);
    await clearWinners();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.sheet, isWide && styles.sheetWide, { opacity, transform: [{ scale }] }]}>
          {/* Pinned Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, isWide && styles.titleWide]}>🏆 WINNERS</Text>
              <Text style={[styles.subtitle, isWide && styles.subtitleWide]}>
                {winners.length} drawn from the tambiolo
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close winners"
              style={[styles.close, isWide && styles.closeWide]}
              hitSlop={8}
            >
              <Text style={[styles.closeText, isWide && { fontSize: 18 }]}>✕</Text>
            </Pressable>
          </View>

          {winners.length >= 5 ? (
            <SearchInput value={search} onChangeText={setSearch} />
          ) : null}

          {/* Scrollable Winners List */}
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator
          >
            {winners.length === 0 ? (
              <Text style={styles.empty}>No winners yet. Spin the tambiolo to draw the first one!</Text>
            ) : filtered.length === 0 ? (
              <Text style={styles.empty}>No matching winners found.</Text>
            ) : (
              paged.map((w) => (
                <View key={w.winnerId} style={[styles.item, narrow && styles.itemNarrow, isWide && styles.itemWide]}>
                  <View style={styles.itemMain}>
                    <View style={[styles.rank, isWide && styles.rankWide]}>
                      <Text style={[styles.rankText, isWide && styles.rankTextWide]}>{ordinal(w.rank)}</Text>
                    </View>
                    <View style={[styles.ball, isWide && styles.ballWide, { backgroundColor: ballColorFor(w.number) }]}>
                      <Text style={[styles.ballText, isWide && styles.ballTextWide]}>{w.number}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.name, isWide && styles.nameWide]}>{w.fullName.toUpperCase()}</Text>
                      <Text style={[styles.meta, isWide && styles.metaWide]}>
                        Age {w.age} · Drawn {formatDateTime(w.drawnAt)}
                      </Text>
                      <Text style={[styles.metaSub, isWide && styles.metaSubWide]}>Added {formatDateTime(w.addedAt)}</Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => restoreWinner(w.winnerId)}
                    style={[styles.restore, narrow && styles.restoreNarrow, isWide && styles.restoreWide]}
                    accessibilityLabel={`Return ${w.fullName} to the drum`}
                  >
                    <Text style={[styles.restoreText, isWide && styles.restoreTextWide]}>↺ Return</Text>
                  </Pressable>
                </View>
              ))
            )}
          </ScrollView>

          {filtered.length > 20 ? (
            <Pagination page={safePage} totalItems={filtered.length} pageSize={20} onPageChange={setPage} />
          ) : null}

          {/* Pinned Footer */}
          {confirmClear ? (
            <View style={styles.confirmBar}>
              <Text style={styles.confirmText}>Clear all {winners.length} winners?</Text>
              <View style={styles.confirmActions}>
                <ThemedButton label="Cancel" variant="secondary" size="sm" onPress={() => setConfirmClear(false)} />
                <ThemedButton label="Yes, Clear" variant="danger" size="sm" onPress={handleConfirmClear} />
              </View>
            </View>
          ) : (
            <View style={styles.footer}>
              {winners.length > 0 ? (
                <ThemedButton
                  label="Clear history"
                  variant="danger"
                  size={isWide ? 'md' : 'sm'}
                  onPress={() => setConfirmClear(true)}
                />
              ) : (
                <View />
              )}
              <ThemedButton label="Close" variant="secondary" size={isWide ? 'md' : 'sm'} onPress={onClose} />
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  sheet: {
    width: '100%',
    maxWidth: 600,
    maxHeight: '88%',
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(242,182,109,0.4)',
    padding: 18,
    gap: 12,
    overflow: 'hidden',
  },
  sheetWide: {
    maxWidth: 980,
    maxHeight: '92%',
    padding: 28,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  title: { color: colors.gold, fontFamily: fonts.serif, fontSize: 24, letterSpacing: 1 },
  titleWide: { fontSize: 32, letterSpacing: 2 },
  subtitle: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 13, marginTop: 2 },
  subtitleWide: { fontSize: 16 },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgElevated,
  },
  closeWide: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  closeText: { color: colors.ivory, fontSize: 14, fontWeight: '700' },
  list: {
    flexShrink: 1,
    minHeight: 80,
  },
  listContent: {
    gap: 10,
    paddingBottom: 6,
  },
  empty: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 28,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(58,50,44,0.7)',
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(232,149,74,0.18)',
  },
  itemNarrow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
  },
  itemWide: {
    padding: 16,
    gap: 14,
  },
  itemMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rank: { minWidth: 36, alignItems: 'center' },
  rankWide: { minWidth: 52 },
  rankText: { color: colors.gold, fontFamily: fonts.serif, fontSize: 15, fontWeight: '700' },
  rankTextWide: { fontSize: 20 },
  ball: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.2)',
  },
  ballWide: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  ballText: { color: colors.bgDeep, fontWeight: '800', fontSize: 13, fontFamily: fonts.sans },
  ballTextWide: { fontSize: 17 },
  name: { color: colors.ivory, fontFamily: fonts.sans, fontWeight: '700', fontSize: 15 },
  nameWide: { fontSize: 22, letterSpacing: 0.5 },
  meta: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 12, marginTop: 2 },
  metaWide: { fontSize: 14, marginTop: 3 },
  metaSub: { color: colors.smoke, fontFamily: fonts.sans, fontSize: 11, marginTop: 1 },
  metaSubWide: { fontSize: 13, marginTop: 2 },
  restore: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.smoke,
    alignSelf: 'center',
  },
  restoreWide: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  restoreNarrow: {
    alignSelf: 'flex-end',
  },
  restoreText: { color: colors.amber, fontFamily: fonts.sans, fontSize: 12, fontWeight: '700' },
  restoreTextWide: { fontSize: 14 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  confirmBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(194,72,58,0.12)',
    borderColor: 'rgba(194,72,58,0.45)',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
  },
  confirmText: {
    color: '#F2B5AC',
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '700',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 'auto',
  },
});
