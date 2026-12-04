import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '@/components/Background';
import { ThemedButton } from '@/components/ThemedButton';
import { ThemedInput } from '@/components/ThemedInput';
import type { UserRole } from '@/lib/auth';
import { useAuthStore } from '@/store/useAuthStore';
import { colors, fonts, radius } from '@/theme/colors';

const brandImage = require('../../assets/brand/wolm1.png');

const ROLES: UserRole[] = ['USHER', 'MEDIA'];

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const login = useAuthStore((s) => s.login);

  const [selectedRole, setSelectedRole] = useState<UserRole>('USHER');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [errorModal, setErrorModal] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    if (!passcode.trim()) {
      setError('Please enter the passcode.');
      return;
    }
    setBusy(true);
    try {
      const ok = await login(selectedRole, passcode);
      if (!ok) {
        setError('Incorrect passcode. Please try again.');
        setErrorModal(true);
        return;
      }
      setError('');
      setPasscode('');
      router.replace('/');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Background imageOpacity={0.22}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <View style={styles.header}>
              <Image source={brandImage} style={styles.logo} contentFit="cover" />
              <Text style={styles.sub}>WOLM TALISAY · SIGN IN</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>SELECT USER</Text>
              <View style={styles.roleList}>
                {ROLES.map((role) => {
                  const active = selectedRole === role;
                  return (
                    <Pressable
                      key={role}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        setSelectedRole(role);
                        if (error) setError('');
                      }}
                      style={[styles.roleCard, active && styles.roleCardActive]}
                    >
                      <View style={styles.roleLeft}>
                        <View style={[styles.radio, active && styles.radioActive]}>
                          {active ? <View style={styles.radioDot} /> : null}
                        </View>
                        <Text style={[styles.roleTitle, active && styles.roleTitleActive]}>{role}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <ThemedInput
              label="Passcode"
              centerLabel
              placeholder="Enter passcode"
              value={passcode}
              onChangeText={(t) => {
                setPasscode(t);
                if (error) setError('');
              }}
              error={error}
              secureTextEntry
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={onSubmit}
            />

            <ThemedButton
              label="SIGN IN"
              variant="gold"
              loading={busy}
              onPress={onSubmit}
              style={{ width: '100%' }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={errorModal} transparent animationType="fade" onRequestClose={() => setErrorModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalIcon}>⚠️</Text>
            <Text style={styles.modalTitle}>Incorrect Passcode</Text>
            <Text style={styles.modalText}>Incorrect passcode. Please try again.</Text>
            <ThemedButton
              label="OK"
              variant="gold"
              onPress={() => setErrorModal(false)}
              style={{ minWidth: 120 }}
            />
          </View>
        </View>
      </Modal>
    </Background>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'rgba(43,37,33,0.9)',
    borderColor: 'rgba(242,182,109,0.4)',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 24,
    gap: 18,
  },
  header: {
    alignItems: 'center',
    gap: 6,
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(242,182,109,0.55)',
    marginBottom: 4,
  },
  brand: {
    color: colors.ivory,
    fontFamily: fonts.serif,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 4,
  },
  sub: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
  section: { gap: 8 },
  label: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  roleList: { gap: 10 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(30,26,23,0.78)',
    borderColor: colors.smoke,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  roleCardActive: {
    borderColor: colors.amber,
    backgroundColor: 'rgba(232,149,74,0.14)',
  },
  roleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.smokeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.gold,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.amber,
  },
  roleTitle: {
    color: colors.ivory,
    fontFamily: fonts.sans,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  roleTitleActive: {
    color: colors.gold,
  },
  roleDesc: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 11,
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(156,149,140,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(156,149,140,0.35)',
  },
  badgeActive: {
    backgroundColor: 'rgba(232,149,74,0.2)',
    borderColor: colors.amber,
  },
  badgeText: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  badgeTextActive: {
    color: colors.gold,
  },
  hint: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 12,
    textAlign: 'center',
  },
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
    borderColor: colors.amber,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  modalIcon: { fontSize: 32 },
  modalTitle: { color: colors.gold, fontFamily: fonts.serif, fontSize: 20, textAlign: 'center' },
  modalText: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
