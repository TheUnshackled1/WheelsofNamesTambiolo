import { Stack, router, usePathname, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ThemedButton } from '@/components/ThemedButton';
import { useAuthStore } from '@/store/useAuthStore';
import { useRaffleStore } from '@/store/useRaffleStore';
import { colors, fonts, radius } from '@/theme/colors';

export default function RootLayout() {
  const ready = useRaffleStore((s) => s.ready);
  const initRaffle = useRaffleStore((s) => s.init);
  const authReady = useAuthStore((s) => s.ready);
  const role = useAuthStore((s) => s.role);
  const welcomeName = useAuthStore((s) => s.welcomeName);
  const dismissWelcome = useAuthStore((s) => s.dismissWelcome);
  const initAuth = useAuthStore((s) => s.init);

  const pathname = usePathname();
  const navState = useRootNavigationState();
  const welcomeScale = useRef(new Animated.Value(0.86)).current;
  const welcomeOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!welcomeName) return;
    welcomeScale.setValue(0.86);
    welcomeOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(welcomeScale, { toValue: 1, friction: 6, tension: 85, useNativeDriver: true }),
      Animated.timing(welcomeOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [welcomeName, welcomeScale, welcomeOpacity]);

  useEffect(() => {
    initRaffle();
    initAuth();
  }, [initRaffle, initAuth]);

  const allReady = ready && authReady;

  useEffect(() => {
    if (!allReady || !navState?.key) return;
    if (!role && pathname !== '/login') {
      router.replace('/login');
    } else if (role && pathname === '/login') {
      router.replace('/');
    }
  }, [allReady, navState?.key, role, pathname]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {allReady ? (
        <>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bgDeep },
              animation: 'fade',
            }}
          >
            <Stack.Screen name="login" options={{ title: 'Tambiolo · Sign In' }} />
            <Stack.Screen name="index" options={{ title: 'Tambiolo · Participants' }} />
            <Stack.Screen name="overall" options={{ title: 'Tambiolo · Overall' }} />
            <Stack.Screen name="draw" options={{ title: 'Tambiolo · Draw' }} />
          </Stack>
          <ConfirmDialog />
          <Modal visible={Boolean(welcomeName)} transparent animationType="none" onRequestClose={dismissWelcome}>
            <View style={styles.modalBackdrop}>
              <Animated.View style={[styles.modalCard, { opacity: welcomeOpacity, transform: [{ scale: welcomeScale }] }]}>
                <Text style={styles.modalIcon}>👋</Text>
                <Text style={styles.modalTitle}>Welcome {welcomeName}!</Text>
                <Text style={styles.modalText}>
                  You are signed in as {role ?? 'USER'}.
                </Text>
                <ThemedButton label="Continue" variant="gold" onPress={dismissWelcome} style={{ minWidth: 140 }} />
              </Animated.View>
            </View>
          </Modal>
        </>
      ) : (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.amber} size="large" />
        </View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.gold,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  modalIcon: { fontSize: 34 },
  modalTitle: { color: colors.gold, fontFamily: fonts.serif, fontSize: 22, textAlign: 'center' },
  modalText: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14, textAlign: 'center' },
});
