import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '@/components/Background';
import { Navbar } from '@/components/Navbar';
import { ThemedButton } from '@/components/ThemedButton';
import { WinnerRevealCard } from '@/components/WinnerRevealCard';
import { WinnersModal } from '@/components/WinnersModal';
import { pickWinner } from '@/lib/secureRandom';
import { isMuted, playWinnerFanfare, setMuted, unlockAudio } from '@/lib/sound';
import { useRaffleStore } from '@/store/useRaffleStore';
import { colors, fonts, radius } from '@/theme/colors';
import { TambioloScene } from '@/three/TambioloScene';
import { useSpinController, type SpinDuration } from '@/three/useSpinController';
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
  const [spinDuration, setSpinDuration] = useState<SpinDuration>(3);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [muted, setMutedState] = useState(() => isMuted());

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) unlockAudio();
  }, [muted]);

  const participantsRef = useRef(participants);
  participantsRef.current = participants;

  const handleReveal = useCallback(
    async (winnerId: string) => {
      playWinnerFanfare();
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

  const handleSelectWinner = useCallback(() => {
    const pool = participantsRef.current;
    if (pool.length === 0) return null;
    return pickWinner(pool).id;
  }, []);

  const { phase, startSpin, startShake, resetToIdle, step } = useSpinController(handleSelectWinner, handleReveal);

  const isBusy = phase === 'spinning' || phase === 'stopping' || phase === 'ejecting';
  const canSpin = !isBusy && participants.length > 0 && !revealedWinner;

  const onSpinPress = useCallback(() => {
    if (participants.length === 0 || isBusy) return;
    unlockAudio();
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    setHeroBall(null);
    setRevealedWinner(null);
    setDropdownOpen(false);
    startSpin(spinDuration);
  }, [participants.length, isBusy, startSpin, spinDuration]);

  const onShakePress = useCallback(() => {
    if (participants.length === 0 || isBusy) return;
    unlockAudio();
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setDropdownOpen(false);
    startShake(spinDuration);
  }, [participants.length, isBusy, startShake, spinDuration]);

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
    unlockAudio();
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    startSpin(spinDuration);
  }, [resetToIdle, startSpin, spinDuration]);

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
            <View style={[styles.spinRow, isSidebar && styles.spinRowWide]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={muted ? 'Unmute sound' : 'Mute sound'}
                onPress={toggleMute}
                style={[styles.muteBtn, isSidebar && styles.muteBtnWide]}
              >
                <Text style={[styles.muteText, isSidebar && { fontSize: 22 }]}>{muted ? '🔇' : '🔊'}</Text>
              </Pressable>

              <View style={styles.dropdownWrap}>
                {dropdownOpen ? (
                  <View style={[styles.dropdownMenu, isSidebar && { bottom: 66 }]}>
                    {([1, 2, 3, 4, 5, 10] as const).map((sec) => {
                      const active = spinDuration === sec;
                      return (
                        <Pressable
                          key={sec}
                          onPress={() => {
                            setSpinDuration(sec);
                            setDropdownOpen(false);
                          }}
                          style={[styles.dropdownItem, active && styles.dropdownItemActive]}
                        >
                          <Text style={[styles.dropdownItemText, isSidebar && { fontSize: 16 }, active && styles.dropdownItemTextActive]}>{sec}s</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Select spin duration"
                  disabled={isBusy}
                  onPress={() => setDropdownOpen((o) => !o)}
                  style={[styles.dropdownBtn, isSidebar && styles.dropdownBtnWide, isBusy && { opacity: 0.45 }]}
                >
                  <Text style={[styles.dropdownText, isSidebar && { fontSize: 18 }]}>{spinDuration}s ▾</Text>
                </Pressable>
              </View>

              <ThemedButton
                label="SPIN ONLY"
                variant="secondary"
                size={isSidebar ? 'lg' : 'md'}
                disabled={!canSpin}
                onPress={onShakePress}
                style={[styles.shakeBtn, isSidebar && styles.shakeBtnWide]}
              />

              <ThemedButton
                label={isBusy ? 'SPINNING...' : 'SPIN SELECT'}
                variant="gold"
                size="lg"
                disabled={!canSpin}
                loading={isBusy}
                onPress={onSpinPress}
                style={[styles.spinBtn, isSidebar && styles.spinBtnWide]}
              />
            </View>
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
  spinRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    zIndex: 20,
  },
  spinRowWide: {
    gap: 14,
  },
  shakeBtn: {
    paddingVertical: 15,
    paddingHorizontal: 18,
  },
  shakeBtnWide: {
    paddingVertical: 18,
    paddingHorizontal: 26,
  },
  dropdownWrap: {
    position: 'relative',
  },
  muteBtn: {
    backgroundColor: colors.bgElevated,
    borderColor: 'rgba(232,149,74,0.45)',
    borderWidth: 1,
    borderRadius: radius.pill,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteBtnWide: {
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  muteText: {
    fontSize: 18,
  },
  dropdownBtn: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.amber,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 15,
    minWidth: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownBtnWide: {
    paddingHorizontal: 22,
    paddingVertical: 18,
    minWidth: 98,
  },
  dropdownText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 15,
    fontWeight: '800',
  },
  dropdownMenu: {
    position: 'absolute',
    bottom: 58,
    left: 0,
    right: 0,
    backgroundColor: colors.bgSurface,
    borderColor: colors.amber,
    borderWidth: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    zIndex: 30,
  },
  dropdownItem: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  dropdownItemActive: {
    backgroundColor: colors.amber,
  },
  dropdownItemText: {
    color: colors.ivory,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '700',
  },
  dropdownItemTextActive: {
    color: colors.bgDeep,
  },
  spinBtn: {
    minWidth: 190,
  },
  spinBtnWide: {
    minWidth: 250,
    paddingVertical: 18,
  },
});
