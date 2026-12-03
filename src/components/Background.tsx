import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { backgroundGradient, colors } from '@/theme/colors';

const brandImage = require('../../assets/brand/wolm1.png');

/** Themed screen background: WOLM image at reduced opacity under a warm gradient. */
export function Background({ children, imageOpacity = 0.22 }: { children: ReactNode; imageOpacity?: number }) {
  return (
    <View style={styles.root}>
      <Image source={brandImage} style={[StyleSheet.absoluteFill, { opacity: imageOpacity }]} contentFit="cover" />
      <LinearGradient
        colors={backgroundGradient.map((c, i) => `${c}${i === 0 ? 'E6' : i === 3 ? 'B3' : 'D9'}`) as unknown as [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgDeep },
});
