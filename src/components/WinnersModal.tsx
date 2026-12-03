import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ThemedButton } from '@/components/ThemedButton';
import { confirmAction } from '@/lib/confirm';
import { formatDateTime } from '@/lib/format';
import { useRaffleStore } from '@/store/useRaffleStore';
import { ballColorFor, colors, fonts, radius } from '@/theme/colors';

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export function WinnersModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const winners = useRaffleStore((s) => s.winners);
  const restoreWinner = useRaffleStore((s) => s.restoreWinner);
  const clearWinners = useRaffleStore((s) => s.clearWinners);

  const onClear = async () => {
    if (await confirmAction('Clear winners?', 'This permanently deletes the winners history.', 'Clear')) await clearWinners();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>🏆 Winners</Text>
              <Text style={styles.subtitle}>{winners.length} drawn from the tambiolo</Text>
            </View>
            <Pressable onPress={onClose} accessibilityLabel="Close winners" style={styles.close} hitSlop={8}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.list} contentContainerStyle={{ gap: 10, paddingBottom: 6 }}>
            {winners.length === 0 ? (
              <Text style={styles.empty}>No winners yet. Spin the tambiolo to draw the first one!</Text>
            ) : (
              winners.map((w, i) => (
                <View key={w.winnerId} style={styles.item}>
                  <View style={styles.rank}>
                    <Text style={styles.rankText}>{ordinal(i + 1)}</Text>
                  </View>
                  <View style={[styles.ball, { backgroundColor: ballColorFor(w.number) }]}>
                    <Text style={styles.ballText}>{w.number}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name} numberOfLines={2}>{w.fullName}</Text>
                    <Text style={styles.meta}>Age {w.age} · Drawn {formatDateTime(w.drawnAt)}</Text>
                    <Text style={styles.metaSub}>Added {formatDateTime(w.addedAt)}</Text>
                  </View>
                  <Pressable onPress={() => restoreWinner(w.winnerId)} style={styles.restore} accessibilityLabel={`Return ${w.fullName} to the drum`}>
                    <Text style={styles.restoreText}>↺ Return</Text>
                  </Pressable>
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.footer}>
            {winners.length > 0 ? <ThemedButton label="Clear history" variant="danger" size="sm" onPress={onClear} /> : <View />}
            <ThemedButton label="Close" variant="secondary" size="sm" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '88%',
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(242,182,109,0.4)',
    padding: 18,
    gap: 14,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { color: colors.gold, fontFamily: fonts.serif, fontSize: 24, letterSpacing: 1 },
  subtitle: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 13, marginTop: 2 },
  close: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgElevated },
  closeText: { color: colors.ivory, fontSize: 14, fontWeight: '700' },
  list: { flexGrow: 0 },
  empty: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 14, textAlign: 'center', paddingVertical: 28 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(58,50,44,0.7)',
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(232,149,74,0.18)',
  },
  rank: { minWidth: 40, alignItems: 'center' },
  rankText: { color: colors.gold, fontFamily: fonts.serif, fontSize: 15, fontWeight: '700' },
  ball: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  ballText: { color: colors.bgDeep, fontWeight: '800', fontSize: 13, fontFamily: fonts.sans },
  name: { color: colors.ivory, fontFamily: fonts.sans, fontWeight: '700', fontSize: 15 },
  meta: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 12, marginTop: 2 },
  metaSub: { color: colors.smoke, fontFamily: fonts.sans, fontSize: 11, marginTop: 1 },
  restore: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.smoke },
  restoreText: { color: colors.amber, fontFamily: fonts.sans, fontSize: 12, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
