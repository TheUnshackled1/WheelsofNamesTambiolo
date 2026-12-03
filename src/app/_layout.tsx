import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useRaffleStore } from '@/store/useRaffleStore';
import { colors } from '@/theme/colors';

export default function RootLayout() {
  const ready = useRaffleStore((s) => s.ready);
  const init = useRaffleStore((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {ready ? (
        <>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bgDeep },
              animation: 'fade',
            }}
          >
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
