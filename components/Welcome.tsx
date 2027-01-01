import { View, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Dawn } from './Dawn';
import { s, Text, Action, teal } from './ui';
export function ReadingOptions({
  size,
  select,
}: {
  size: number;
  select: (size: number) => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={s.lead}>
        Text size
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[1, 1.15, 1.3].map((n, i) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityState={{ selected: size === n }}
            style={{
              padding: 12,
              minHeight: 48,
              justifyContent: 'center',
              borderRadius: 14,
              backgroundColor: size === n ? teal : '#e2eee6',
            }}
            onPress={() => select(n)}
          >
            <Text
              style={[
                s.link,
                { fontSize: 14, color: size === n ? 'white' : teal },
              ]}
            >
              {['Default', 'Large', 'Larger'][i]}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function Welcome({
  start,
  size,
  select,
}: {
  start: () => void;
  size: number;
  select: (size: number) => void;
}) {
  return (
    <>
      <Dawn caption="WELCOME TO MLPC" title="A moment of prayer, every day" />
      <View style={s.panel}>
        <Text style={s.lead}>
          Pray for the people who shape what we watch, read and hear.
        </Text>
        {(
          [
            [
              'sunrise',
              'Start with Today',
              'Choose a media leader or cultural influencer to see their story and prayer points.',
            ],
            [
              'book-open',
              'Keep a journal',
              'Save a favourite or write a private reflection. Both stay on this phone.',
            ],
            [
              'bell',
              'Choose a routine',
              'Reminders are optional. Pick your own days and time when you’re ready.',
            ],
          ] as const
        ).map(([icon, label, detail]) => (
          <View key={icon} style={{ flexDirection: 'row', gap: 13 }}>
            <View style={s.icon}>
              <Feather name={icon} size={21} color={teal} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.lead}>{label}</Text>
              <Text style={s.body}>{detail}</Text>
            </View>
          </View>
        ))}
        <Action label="Open today’s prayers" onPress={start} />
      </View>
      <View style={s.panel}>
        <ReadingOptions size={size} select={select} />
      </View>
    </>
  );
}
