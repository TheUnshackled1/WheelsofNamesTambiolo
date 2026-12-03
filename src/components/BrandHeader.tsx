import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme/colors';

const brandImage = require('../../assets/brand/wolm1.png');

export function BrandHeader({ subtitle, right, compact }: { subtitle?: string; right?: ReactNode; compact?: boolean }) {
  return (
    <View style={styles.row}>
      <View style={styles.brand}>
        <Image source={brandImage} style={[styles.logo, compact && styles.logoCompact]} contentFit="cover" />
        <View style={{ flexShrink: 1 }}>
          <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={1} adjustsFontSizeToFit>
            TAMBIOLO
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, compact && styles.subtitleCompact]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 14, flexShrink: 1 },
  logo: { width: 58, height: 58, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(242,182,109,0.5)' },
  logoCompact: { width: 42, height: 42, borderRadius: 12 },
  title: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 28, letterSpacing: 6 },
  titleCompact: { fontSize: 18, letterSpacing: 3 },
  subtitle: { color: colors.gold, fontFamily: fonts.serif, fontSize: 13, letterSpacing: 2.5, marginTop: 2 },
  subtitleCompact: { fontSize: 10, letterSpacing: 1.8 },
});
