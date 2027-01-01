import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

export const navy = '#103d3c',
  ink = '#173c39',
  teal = '#106555';
export const s = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: '#f7f6f0' },
  page: { paddingHorizontal: 18, paddingBottom: 32, paddingTop: 12, gap: 16 },
  title: {
    fontSize: 29,
    lineHeight: 35,
    fontFamily: 'Lora',
    color: ink,
    letterSpacing: -0.6,
  },
  lead: { fontSize: 19, lineHeight: 27, fontFamily: 'Bold', color: ink },
  body: { color: '#49605d', fontSize: 15, lineHeight: 22, fontFamily: 'Body' },
  label: {
    fontSize: 11,
    lineHeight: 18,
    color: teal,
    fontFamily: 'Bold',
    letterSpacing: 1,
  },
  link: { color: teal, fontSize: 16, fontFamily: 'Bold', textAlign: 'center' },
  panel: {
    padding: 19,
    gap: 14,
    borderRadius: 22,
    backgroundColor: 'white',
    borderColor: '#e3e6dd',
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e3f0e8',
  },
  field: {
    minHeight: 50,
    paddingHorizontal: 14,
    fontFamily: 'Body',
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
    borderRadius: 16,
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
        quiet && { backgroundColor: '#e9f3ee' },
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
      <Text style={[s.body, { fontFamily: 'Bold' }]}>{label}</Text>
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
