import { Stack, router, usePathname, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAuthStore } from '@/store/useAuthStore';
import { useRaffleStore } from '@/store/useRaffleStore';
import { colors } from '@/theme/colors';

export default function RootLayout() {
  const ready = useRaffleStore((s) => s.ready);
  const initRaffle = useRaffleStore((s) => s.init);
  const authReady = useAuthStore((s) => s.ready);
  const role = useAuthStore((s) => s.role);
  const initAuth = useAuthStore((s) => s.init);

  const pathname = usePathname();
  const navState = useRootNavigationState();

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
});
