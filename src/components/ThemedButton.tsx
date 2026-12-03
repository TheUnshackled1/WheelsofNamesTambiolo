import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius } from '@/theme/colors';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const palette: Record<Variant, { bg: string; bgPressed: string; fg: string; border: string }> = {
  primary: { bg: colors.copper, bgPressed: colors.copperDark, fg: colors.ivory, border: colors.amber },
  gold: { bg: colors.amber, bgPressed: colors.gold, fg: colors.bgDeep, border: colors.gold },
  secondary: { bg: colors.bgElevated, bgPressed: colors.bgSurface, fg: colors.ivory, border: colors.smoke },
  ghost: { bg: 'transparent', bgPressed: 'rgba(245,239,230,0.08)', fg: colors.ivory, border: 'transparent' },
  danger: { bg: 'transparent', bgPressed: 'rgba(194,72,58,0.15)', fg: '#E58B7F', border: colors.danger },
};

export function ThemedButton({ label, onPress, variant = 'primary', disabled, loading, icon, size = 'md', style, accessibilityLabel }: Props) {
  const p = palette[variant];
  const pad = size === 'lg' ? { paddingVertical: 16, paddingHorizontal: 34 } : size === 'sm' ? { paddingVertical: 7, paddingHorizontal: 12 } : { paddingVertical: 11, paddingHorizontal: 20 };
  const fontSize = size === 'lg' ? 20 : size === 'sm' ? 13 : 15;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        pad,
        { backgroundColor: pressed ? p.bgPressed : p.bg, borderColor: p.border, opacity: disabled ? 0.45 : 1 },
        variant === 'gold' && size === 'lg' && styles.glow,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={p.fg} size="small" /> : icon}
        <Text style={[styles.label, { color: p.fg, fontSize, letterSpacing: size === 'lg' ? 3 : 0.5 }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: fonts.sans, fontWeight: '700' },
  glow: {
    shadowColor: colors.gold,
    shadowOpacity: 0.55,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
});
