import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRaffleStore } from '@/store/useRaffleStore';
import { colors, fonts, radius } from '@/theme/colors';

const brandImage = require('../../assets/brand/wolm1.png');

interface Props {
  disabled?: boolean;
  onOpenWinners: () => void;
}

export function Navbar({ disabled = false, onOpenWinners }: Props) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const compact = width < 600;

  const participantCount = useRaffleStore((s) => s.participants.length);
  const winnerCount = useRaffleStore((s) => s.winners.length);

  const isDraw = pathname === '/draw';
  const isParticipants = !isDraw;

  const go = (target: '/' | '/draw') => {
    if (disabled) return;
    if ((target === '/draw' && isDraw) || (target === '/' && isParticipants)) return;
    router.replace(target);
  };

  return (
    <View style={[styles.bar, { paddingTop: insets.top + 10 }]}>
      <View style={styles.inner}>
        {/* Brand */}
        <Pressable onPress={() => go('/')} disabled={disabled} style={styles.brand}>
          <Image source={brandImage} style={styles.logo} contentFit="cover" />
          {!compact ? (
            <View>
              <Text style={styles.title}>TAMBIOLO</Text>
              <Text style={styles.subtitle}>WOLM TALISAY</Text>
            </View>
          ) : null}
        </Pressable>

        {/* Template Tabs */}
        <View style={styles.tabs}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isParticipants }}
            disabled={disabled}
            onPress={() => go('/')}
            style={[styles.tab, isParticipants && styles.tabActive, disabled && styles.disabled]}
          >
            <Text style={[styles.tabText, isParticipants && styles.tabTextActive]}>
              {compact ? `List (${participantCount})` : `Participants (${participantCount})`}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isDraw }}
            disabled={disabled}
            onPress={() => go('/draw')}
            style={[styles.tab, isDraw && styles.tabActive, disabled && styles.disabled]}
          >
            <Text style={[styles.tabText, isDraw && styles.tabTextActive]}>
              {compact ? '3D Drum' : '3D Tambiolo'}
            </Text>
          </Pressable>
        </View>

        {/* Winners Modal Trigger */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View winners (${winnerCount})`}
          disabled={disabled}
          onPress={onOpenWinners}
          style={[styles.winnersBtn, disabled && styles.disabled]}
        >
          <Text style={styles.winnersText}>🏆 {winnerCount}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    backgroundColor: 'rgba(30, 26, 23, 0.88)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(232, 149, 74, 0.25)',
    zIndex: 20,
  },
  inner: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(242, 182, 109, 0.5)',
  },
  title: {
    color: colors.ivory,
    fontFamily: fonts.serif,
    fontSize: 16,
    letterSpacing: 3,
  },
  subtitle: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(43, 37, 33, 0.9)',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(107, 101, 94, 0.45)',
    padding: 3,
    gap: 4,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  tabActive: {
    backgroundColor: colors.amber,
  },
  tabText: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '700',
  },
  tabTextActive: {
    color: colors.bgDeep,
  },
  winnersBtn: {
    backgroundColor: colors.bgElevated,
    borderColor: 'rgba(242, 182, 109, 0.4)',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  winnersText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.45,
  },
});
