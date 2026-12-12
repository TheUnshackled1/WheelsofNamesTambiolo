import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ThemedButton } from '@/components/ThemedButton';
import { formatDateTime } from '@/lib/format';
import { ballColorFor, colors, fonts, radius } from '@/theme/colors';
import type { Winner } from '@/types';

interface Props {
  winner: Winner | null;
  remainingCount: number;
  onSpinAgain: () => void;
  onViewWinners: () => void;
  onClose: () => void;
}

const CONFETTI_COLORS = [colors.gold, colors.amber, colors.ivory, colors.copperLight, '#FFE0A3'];

function ConfettiBurst({ active }: { active: boolean }) {
  const { width, height } = useWindowDimensions();
  const anim = useRef(new Animated.Value(0)).current;

  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 37) % 100) / 100,
        delay: (i % 7) * 0.05,
        speed: 0.75 + (i % 5) * 0.14,
        drift: ((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 14)),
        size: 7 + (i % 4) * 3,
        rot: (i % 6) * 60,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      })),
    [],
  );

  useEffect(() => {
    if (!active) return;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 2400,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [active, anim]);

  if (!active) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((p, idx) => {
        const translateY = anim.interpolate({
          inputRange: [0, 1],
          outputRange: [-40, height * 0.85 * p.speed],
        });
        const translateX = anim.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [0, p.drift, -p.drift * 0.6],
        });
        const opacity = anim.interpolate({
          inputRange: [0, 0.1, 0.8, 1],
          outputRange: [0, 1, 1, 0],
        });
        const rotate = anim.interpolate({
          inputRange: [0, 1],
          outputRange: [`${p.rot}deg`, `${p.rot + 360}deg`],
        });
        return (
          <Animated.View
            key={idx}
            style={{
              position: 'absolute',
              left: p.x * width,
              top: 20,
              width: p.size,
              height: p.size * 0.55,
              borderRadius: 2,
              backgroundColor: p.color,
              opacity,
              transform: [{ translateY }, { translateX }, { rotate }],
            }}
          />
        );
      })}
    </View>
  );
}

export function WinnerRevealCard({ winner, remainingCount, onSpinAgain, onViewWinners, onClose }: Props) {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const scale = useRef(new Animated.Value(0.84)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!winner) return;
    scale.setValue(0.84);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [winner, scale, opacity]);

  return (
    <Modal visible={Boolean(winner)} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ConfettiBurst active={Boolean(winner)} />
        {winner ? (
          <Animated.View style={[styles.card, isWide && styles.cardWide, { opacity, transform: [{ scale }] }]}>
            <Text style={[styles.eyebrow, isWide && styles.eyebrowWide]}>🎉 WINNER DRAWN</Text>

            <View style={[styles.heroBall, isWide && styles.heroBallWide, { backgroundColor: ballColorFor(winner.number) }]}>
              <View style={styles.heroBadge}>
                <Text style={[styles.heroNumber, isWide && styles.heroNumberWide]}>#{winner.number}</Text>
              </View>
            </View>

            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                styles.name,
                isWide && {
                  fontSize: winner.fullName.length <= 18 ? 52 : winner.fullName.length <= 24 ? 42 : 34,
                  lineHeight: 62,
                  letterSpacing: 1.5,
                },
              ]}
            >
              {winner.fullName.toUpperCase()}
            </Text>

            <View style={styles.metaGrid}>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>AGE</Text>
                <Text style={[styles.metaValue, isWide && styles.metaValueWide]}>{winner.age}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>TIME ADDED</Text>
                <Text style={[styles.metaValue, isWide && styles.metaValueWide]}>{formatDateTime(winner.addedAt)}</Text>
              </View>
            </View>

            <Text style={styles.note}>Moved out of the tambiolo and saved to Winners.</Text>

            <View style={styles.actions}>
              {remainingCount > 0 ? (
                <ThemedButton
                  label="SPIN AGAIN"
                  variant="gold"
                  size={isWide ? 'lg' : 'md'}
                  onPress={onSpinAgain}
                  style={styles.fullBtn}
                />
              ) : null}
              <View style={styles.rowBtns}>
                <ThemedButton
                  label="🏆 WINNERS"
                  variant="primary"
                  size={isWide ? 'md' : 'sm'}
                  onPress={onViewWinners}
                  style={{ flex: 1 }}
                />
                <ThemedButton
                  label="CLOSE"
                  variant="secondary"
                  size={isWide ? 'md' : 'sm'}
                  onPress={onClose}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 14, 11, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.gold,
    padding: 24,
    alignItems: 'center',
    gap: 14,
    shadowColor: colors.gold,
    shadowOpacity: 0.45,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  cardWide: {
    maxWidth: 960,
    padding: 36,
    gap: 18,
  },
  eyebrow: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 3,
  },
  eyebrowWide: {
    fontSize: 15,
    letterSpacing: 4,
  },
  heroBall: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.ivory,
    marginTop: 4,
  },
  heroBallWide: {
    width: 104,
    height: 104,
    borderRadius: 52,
  },
  heroBadge: {
    backgroundColor: colors.ivory,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  heroNumber: {
    color: colors.bgDeep,
    fontFamily: fonts.sans,
    fontWeight: '900',
    fontSize: 18,
  },
  heroNumberWide: {
    fontSize: 24,
  },
  name: {
    color: colors.ivory,
    fontFamily: fonts.serif,
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.8,
  },
  metaGrid: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30,26,23,0.65)',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(232,149,74,0.22)',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  metaCell: { flex: 1, alignItems: 'center', gap: 2 },
  divider: { width: 1, height: 32, backgroundColor: 'rgba(107,101,94,0.45)' },
  metaLabel: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },
  metaValue: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  metaValueWide: { fontSize: 16 },
  note: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 12, textAlign: 'center' },
  actions: { width: '100%', gap: 10, marginTop: 4 },
  fullBtn: { width: '100%' },
  rowBtns: { flexDirection: 'row', gap: 10 },
});
