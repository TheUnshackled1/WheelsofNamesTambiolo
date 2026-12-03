import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '@/components/Background';
import { Navbar } from '@/components/Navbar';
import { ThemedButton } from '@/components/ThemedButton';
import { WinnerRevealCard } from '@/components/WinnerRevealCard';
import { WinnersModal } from '@/components/WinnersModal';
import { pickWinner } from '@/lib/secureRandom';
import { useRaffleStore } from '@/store/useRaffleStore';
import { colors, fonts, radius } from '@/theme/colors';
import { TambioloScene } from '@/three/TambioloScene';
import { useSpinController } from '@/three/useSpinController';
import type { Participant, Winner } from '@/types';

export default function DrawScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isSidebar = width >= 768;
  const allParticipants = useRaffleStore((s) => s.participants);
  const participants = useMemo(() => allParticipants.filter((p) => p.category === 'Member'), [allParticipants]);
  const recordWinner = useRaffleStore((s) => s.recordWinner);

  const [revealedWinner, setRevealedWinner] = useState<Winner | null>(null);
  const [heroBall, setHeroBall] = useState<Participant | null>(null);
  const [showWinners, setShowWinners] = useState(false);

  const participantsRef = useRef(participants);
  participantsRef.current = participants;

  const handleReveal = useCallback(
    async (winnerId: string) => {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      const picked = participantsRef.current.find((p) => p.id === winnerId) ?? null;
      if (picked) setHeroBall(picked);
      const saved = await recordWinner(winnerId);
      if (saved) setRevealedWinner(saved);
    },
    [recordWinner],
  );

  const { phase, startSpin, resetToIdle, step } = useSpinController(handleReveal);

  const isBusy = phase === 'spinning' || phase === 'stopping' || phase === 'ejecting';
  const canSpin = !isBusy && participants.length > 0 && !revealedWinner;

  const onSpinPress = useCallback(() => {
    if (participants.length === 0 || isBusy) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    setHeroBall(null);
    setRevealedWinner(null);
    const chosen = pickWinner(participants);
    startSpin(chosen.id);
  }, [participants, isBusy, startSpin]);

  const onCloseReveal = useCallback(() => {
    setRevealedWinner(null);
    setHeroBall(null);
    resetToIdle();
  }, [resetToIdle]);

  const onSpinAgain = useCallback(() => {
    const pool = useRaffleStore.getState().participants.filter((p) => p.category === 'Member');
    setRevealedWinner(null);
    setHeroBall(null);
    resetToIdle();
    if (pool.length === 0) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    const chosen = pickWinner(pool);
    startSpin(chosen.id);
  }, [resetToIdle, startSpin]);

  return (
    <Background imageOpacity={0.18}>
      <View style={[styles.shell, isSidebar && styles.shellRow]}>
        <Navbar disabled={isBusy} onOpenWinners={() => setShowWinners(true)} />
        <View style={styles.main}>
          <View style={styles.stage}>
            <TambioloScene participants={participants} heroBall={heroBall} phase={phase} stepSpin={step} />

            {participants.length === 0 && !revealedWinner && !isBusy ? (
              <View style={styles.emptyOverlay} pointerEvents="box-none">
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>No Members in the tambiolo</Text>
                  <Text style={styles.emptyText}>
                    Only Members enter the 3D Tambiolo. Add a Member in Participants, or check Overall for Visitors.
                  </Text>
                  <View style={styles.emptyBtns}>
                    <ThemedButton label="🏆 View Winners" variant="gold" size="sm" onPress={() => setShowWinners(true)} />
                    <ThemedButton label="← Add People" variant="secondary" size="sm" onPress={() => router.back()} />
                  </View>
                </View>
              </View>
            ) : null}
          </View>

          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 18 }]}>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>
                {phase === 'spinning'
                  ? 'Spinning the tambiolo...'
                  : phase === 'stopping'
                    ? 'Slowing down...'
                    : phase === 'ejecting'
                      ? 'Drawing the winning ball...'
                      : `${participants.length} ball${participants.length === 1 ? '' : 's'} inside · Drag to rotate view`}
              </Text>
            </View>

            <ThemedButton
              label={isBusy ? 'SPINNING...' : 'SPIN'}
              variant="gold"
              size="lg"
              disabled={!canSpin}
              loading={isBusy}
              onPress={onSpinPress}
              style={styles.spinBtn}
            />
          </View>
        </View>
      </View>

      <WinnerRevealCard
        winner={revealedWinner}
        remainingCount={participants.length}
        onSpinAgain={onSpinAgain}
        onViewWinners={() => {
          onCloseReveal();
          setShowWinners(true);
        }}
        onClose={onCloseReveal}
      />

      <WinnersModal visible={showWinners} onClose={() => setShowWinners(false)} />
    </Background>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  shellRow: { flexDirection: 'row' },
  main: { flex: 1 },
  topBar: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    zIndex: 10,
  },
  topInner: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stage: {
    flex: 1,
    position: 'relative',
  },
  emptyOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  emptyCard: {
    backgroundColor: 'rgba(43, 37, 33, 0.92)',
    borderColor: 'rgba(242, 182, 109, 0.45)',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 22,
    maxWidth: 380,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { color: colors.gold, fontFamily: fonts.serif, fontSize: 20, textAlign: 'center' },
  emptyText: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  emptyBtns: { flexDirection: 'row', gap: 10, marginTop: 6 },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    alignItems: 'center',
    gap: 12,
  },
  statusPill: {
    backgroundColor: 'rgba(30, 26, 23, 0.72)',
    borderColor: 'rgba(232, 149, 74, 0.25)',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  statusText: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 13,
  },
  spinBtn: {
    minWidth: 230,
  },
});
