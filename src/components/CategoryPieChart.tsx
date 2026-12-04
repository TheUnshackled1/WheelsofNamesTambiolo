import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme/colors';

interface Props {
  memberCount: number;
  visitorCount: number;
  winnerCount: number;
  averageAge: number | null;
}

const SIZE = 118;
const HALF = SIZE / 2;

/**
 * Pure React Native 2-slice Pie Chart (works identically on Web, iOS, and Android
 * without requiring react-native-svg).
 */
function PieGraphic({ memberRatio, empty }: { memberRatio: number; empty: boolean }) {
  if (empty) {
    return (
      <View style={[styles.pieBase, { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.smoke }]}>
        <Text style={styles.emptyPie}>0%</Text>
      </View>
    );
  }

  const deg = Math.max(0, Math.min(360, memberRatio * 360));
  const rightRot = Math.min(deg, 180);
  const leftRot = Math.max(0, deg - 180);

  return (
    <View style={[styles.pieBase, { backgroundColor: colors.smokeLight }]}>
      {/* Right half (0°..180°) */}
      <View style={styles.rightMask}>
        <View style={[styles.rotator, { left: -HALF, transform: [{ rotate: `${rightRot - 180}deg` }] }]}>
          <View style={[styles.halfCircle, styles.rightHalf, { backgroundColor: colors.amber }]} />
        </View>
      </View>

      {/* Left half (180°..360°) */}
      {deg > 180 ? (
        <View style={styles.leftMask}>
          <View style={[styles.rotator, { left: 0, transform: [{ rotate: `${leftRot - 180}deg` }] }]}>
            <View style={[styles.halfCircle, styles.leftHalf, { backgroundColor: colors.amber }]} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function CategoryPieChart({ memberCount, visitorCount, winnerCount, averageAge }: Props) {
  const total = memberCount + visitorCount;
  const memberPct = total > 0 ? Math.round((memberCount / total) * 100) : 0;
  const visitorPct = total > 0 ? 100 - memberPct : 0;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>DESCRIPTIVE ANALYTICS</Text>
      <View style={styles.body}>
        <PieGraphic memberRatio={total > 0 ? memberCount / total : 0} empty={total === 0} />

        <View style={styles.legend}>
          <View style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: colors.amber }]} />
            <Text style={styles.legendLabel}>Members</Text>
            <Text style={styles.legendValue}>
              {memberCount} <Text style={styles.legendPct}>({memberPct}%)</Text>
            </Text>
          </View>

          <View style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: colors.smokeLight }]} />
            <Text style={styles.legendLabel}>Visitors</Text>
            <Text style={styles.legendValue}>
              {visitorCount} <Text style={styles.legendPct}>({visitorPct}%)</Text>
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.statsRow}>
            <View style={styles.statChip}>
              <Text style={styles.statLabel}>AVERAGE AGE</Text>
              <Text style={styles.statVal}>{averageAge !== null ? `${averageAge} yrs` : '—'}</Text>
            </View>
            <View style={styles.statChip}>
              <Text style={styles.statLabel}>WINNERS DRAWN</Text>
              <Text style={styles.statVal}>{winnerCount}</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(43,37,33,0.82)',
    borderColor: 'rgba(232,149,74,0.28)',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 16,
    gap: 14,
  },
  title: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  body: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  pieBase: {
    width: SIZE,
    height: SIZE,
    borderRadius: HALF,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPie: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '700',
  },
  rightMask: {
    position: 'absolute',
    top: 0,
    left: HALF,
    width: HALF,
    height: SIZE,
    overflow: 'hidden',
  },
  leftMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: HALF,
    height: SIZE,
    overflow: 'hidden',
  },
  rotator: {
    position: 'absolute',
    top: 0,
    width: SIZE,
    height: SIZE,
  },
  halfCircle: {
    position: 'absolute',
    top: 0,
    width: HALF,
    height: SIZE,
  },
  rightHalf: {
    left: HALF,
    borderTopRightRadius: HALF,
    borderBottomRightRadius: HALF,
  },
  leftHalf: {
    left: 0,
    borderTopLeftRadius: HALF,
    borderBottomLeftRadius: HALF,
  },
  legend: {
    flex: 1,
    minWidth: 200,
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendLabel: {
    flex: 1,
    color: colors.ivory,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  legendValue: {
    color: colors.ivory,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '800',
  },
  legendPct: {
    color: colors.smokeLight,
    fontWeight: '600',
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(107,101,94,0.35)',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statChip: {
    flex: 1,
    backgroundColor: 'rgba(30,26,23,0.6)',
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 2,
  },
  statLabel: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  statVal: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '800',
  },
});
