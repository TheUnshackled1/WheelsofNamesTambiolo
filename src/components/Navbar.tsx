import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { useState } from 'react';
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
  const isSidebar = width >= 768;
  const compact = width < 600;
  const [hidden, setHidden] = useState(false);

  const participantCount = useRaffleStore((s) => s.participants.length);
  const winnerCount = useRaffleStore((s) => s.winners.length);

  const isDraw = pathname === '/draw';
  const isParticipants = !isDraw;

  const go = (target: '/' | '/draw') => {
    if (disabled) return;
    if ((target === '/draw' && isDraw) || (target === '/' && isParticipants)) return;
    router.replace(target);
  };

  if (isSidebar) {
    if (hidden) {
      return (
        <View style={[styles.collapsedRail, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show navigation"
            disabled={disabled}
            onPress={() => setHidden(false)}
            style={[styles.floatingToggle, disabled && styles.disabled]}
          >
            <Text style={styles.toggleText}>☰</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={[styles.sidebar, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.sideHeader}>
          <Pressable onPress={() => go('/')} disabled={disabled} style={styles.sideBrand}>
            <Image source={brandImage} style={styles.sideLogo} contentFit="cover" />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.title} numberOfLines={1}>TAMBIOLO</Text>
              <Text style={styles.subtitle}>WOLM TALISAY</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hide navigation"
            disabled={disabled}
            onPress={() => setHidden(true)}
            style={styles.hideBtn}
            hitSlop={8}
          >
            <Text style={styles.hideBtnText}>«</Text>
          </Pressable>
        </View>

        <View style={styles.sideNav}>
          <Text style={styles.navLabel}>TEMPLATES</Text>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isParticipants }}
            disabled={disabled}
            onPress={() => go('/')}
            style={[styles.sideItem, isParticipants && styles.sideItemActive, disabled && styles.disabled]}
          >
            <Text style={[styles.sideItemText, isParticipants && styles.sideItemTextActive]}>Participants</Text>
            <View style={[styles.badge, isParticipants && styles.badgeActive]}>
              <Text style={[styles.badgeText, isParticipants && styles.badgeTextActive]}>{participantCount}</Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isDraw }}
            disabled={disabled}
            onPress={() => go('/draw')}
            style={[styles.sideItem, isDraw && styles.sideItemActive, disabled && styles.disabled]}
          >
            <Text style={[styles.sideItemText, isDraw && styles.sideItemTextActive]}>3D Tambiolo</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View winners (${winnerCount})`}
          disabled={disabled}
          onPress={onOpenWinners}
          style={[styles.sideWinners, disabled && styles.disabled]}
        >
          <Text style={styles.winnersText}>🏆 Winners</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{winnerCount}</Text>
          </View>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.bar, { paddingTop: insets.top + 10 }]}>
      <View style={styles.inner}>
        <Pressable onPress={() => go('/')} disabled={disabled} style={styles.brand}>
          <Image source={brandImage} style={styles.logo} contentFit="cover" />
          {!compact ? (
            <View>
              <Text style={styles.title} numberOfLines={1}>TAMBIOLO</Text>
              <Text style={styles.subtitle}>WOLM TALISAY</Text>
            </View>
          ) : null}
        </Pressable>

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
  sidebar: {
    width: 256,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(24, 20, 17, 0.92)',
    borderRightWidth: 1,
    borderRightColor: 'rgba(232, 149, 74, 0.25)',
    justifyContent: 'space-between',
    gap: 24,
    zIndex: 20,
  },
  collapsedRail: {
    width: 60,
    alignItems: 'center',
    backgroundColor: 'rgba(24, 20, 17, 0.72)',
    borderRightWidth: 1,
    borderRightColor: 'rgba(232, 149, 74, 0.2)',
    zIndex: 20,
  },
  sideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sideBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  hideBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: 'rgba(232, 149, 74, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hideBtnText: {
    color: colors.ivory,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18,
  },
  floatingToggle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: 'rgba(242, 182, 109, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    color: colors.gold,
    fontSize: 18,
    fontWeight: '700',
  },
  sideLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(242, 182, 109, 0.5)',
  },
  sideNav: {
    flex: 1,
    gap: 8,
  },
  navLabel: {
    color: colors.smoke,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 4,
    paddingHorizontal: 10,
  },
  sideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sideItemActive: {
    backgroundColor: colors.amber,
    borderColor: colors.gold,
  },
  sideItemText: {
    color: colors.ivory,
    fontFamily: fonts.sans,
    fontSize: 15,
    fontWeight: '700',
  },
  sideItemTextActive: {
    color: colors.bgDeep,
  },
  badge: {
    backgroundColor: 'rgba(245, 239, 230, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  badgeActive: {
    backgroundColor: 'rgba(30, 26, 23, 0.2)',
  },
  badgeText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '800',
  },
  badgeTextActive: {
    color: colors.bgDeep,
  },
  sideWinners: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgElevated,
    borderColor: 'rgba(242, 182, 109, 0.4)',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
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
    fontSize: 15,
    letterSpacing: 2.2,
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
