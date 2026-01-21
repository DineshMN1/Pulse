import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
} from 'react-native';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useColorScheme } from './useColorScheme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  maxLength?: number;
  showCharCount?: boolean;
}

export function Input({
  label,
  error,
  maxLength = 280,
  showCharCount = false,
  value,
  ...props
}: InputProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      )}
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.card,
            color: colors.text,
            borderColor: error ? Colors.error : colors.border,
          },
        ]}
        placeholderTextColor={colors.textSecondary}
        maxLength={maxLength}
        value={value}
        {...props}
      />
      <View style={styles.footer}>
        {error && <Text style={styles.error}>{error}</Text>}
        {showCharCount && (
          <Text style={[styles.charCount, { color: colors.textSecondary }]}>
            {value?.length || 0}/{maxLength}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Layout.spacing.md,
  },
  label: {
    fontSize: Layout.fontSize.sm,
    fontWeight: Layout.fontWeight.medium,
    marginBottom: Layout.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    fontSize: Layout.fontSize.md,
    minHeight: 48,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Layout.spacing.xs,
  },
  error: {
    color: Colors.error,
    fontSize: Layout.fontSize.sm,
  },
  charCount: {
    fontSize: Layout.fontSize.xs,
    marginLeft: 'auto',
  },
});

export default Input;
