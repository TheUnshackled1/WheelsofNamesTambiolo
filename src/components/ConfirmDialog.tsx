import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { ThemedButton } from '@/components/ThemedButton';
import { registerConfirmHandler, type ConfirmRequest } from '@/lib/confirm';
import { colors, fonts, radius } from '@/theme/colors';

export function ConfirmDialog() {
  const [req, setReq] = useState<ConfirmRequest | null>(null);

  useEffect(() => {
    return registerConfirmHandler(setReq);
  }, []);

  const close = (result: boolean) => {
    const current = req;
    setReq(null);
    current?.resolve(result);
  };

  return (
    <Modal visible={Boolean(req)} transparent animationType="fade" onRequestClose={() => close(false)}>
      <View style={styles.backdrop}>
        {req ? (
          <View style={styles.card}>
            <Text style={styles.icon}>⚠️</Text>
            <Text style={styles.title}>{req.title}</Text>
            <Text style={styles.message}>{req.message}</Text>
            <View style={styles.actions}>
              <ThemedButton label="Cancel" variant="secondary" size="sm" onPress={() => close(false)} style={{ flex: 1 }} />
              <ThemedButton label={req.confirmLabel} variant="danger" size="sm" onPress={() => close(true)} style={{ flex: 1 }} />
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.amber,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  icon: { fontSize: 32 },
  title: { color: colors.gold, fontFamily: fonts.serif, fontSize: 20, textAlign: 'center' },
  message: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 4 },
});
