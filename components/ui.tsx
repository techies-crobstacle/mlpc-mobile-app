import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

export const navy = '#123551',
  ink = '#142f46',
  teal = '#08615d';
export const s = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: navy },
  page: { paddingHorizontal: 20, paddingBottom: 36, paddingTop: 18, gap: 18 },
  title: {
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '700',
    color: ink,
    letterSpacing: -0.6,
  },
  lead: { fontSize: 19, lineHeight: 27, fontWeight: '600', color: ink },
  body: { color: '#395568', fontSize: 16, lineHeight: 24 },
  label: {
    fontSize: 13,
    lineHeight: 18,
    color: teal,
    fontWeight: '700',
    letterSpacing: 1,
  },
  link: { color: teal, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  panel: { padding: 21, gap: 14, borderRadius: 20, backgroundColor: 'white' },
  field: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderColor: '#b1c2cd',
    borderWidth: 1,
    color: ink,
    fontSize: 16,
    backgroundColor: 'white',
  },
  action: {
    backgroundColor: teal,
    minHeight: 50,
    paddingVertical: 13,
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderRadius: 11,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    minHeight: 56,
    gap: 12,
  },
  error: { color: '#9a2826', fontSize: 15, lineHeight: 22 },
});
export function Action({
  label,
  onPress,
  disabled = false,
  quiet = false,
  danger = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  quiet?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.action,
        danger && { backgroundColor: '#9a2826' },
        quiet && { backgroundColor: '#edf5f4' },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      <Text style={[s.link, !quiet && { color: 'white' }]}>{label}</Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={[s.body, { fontWeight: '600' }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={s.field}
        autoCorrect={false}
        autoCapitalize="none"
        {...props}
      />
    </View>
  );
}
