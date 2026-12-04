import { forwardRef } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { colors, fonts, radius } from '@/theme/colors';

interface Props extends TextInputProps {
  label: string;
  error?: string;
  centerLabel?: boolean;
}

export const ThemedInput = forwardRef<TextInputInstance, Props>(function ThemedInput({ label, error, centerLabel, style, ...rest }, ref) {
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, centerLabel && styles.labelCenter]}>{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={colors.smoke}
        selectionColor={colors.amber}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...rest}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  labelCenter: { textAlign: 'center' },
  input: {
    backgroundColor: 'rgba(30,26,23,0.75)',
    borderColor: colors.smoke,
    borderWidth: 1,
    borderRadius: radius.md,
    color: colors.ivory,
    fontFamily: fonts.sans,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputError: { borderColor: colors.danger },
  error: { color: '#E58B7F', fontFamily: fonts.sans, fontSize: 12 },
});
