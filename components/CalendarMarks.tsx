import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { s, teal, Text } from './ui';

export function CategoryLabel({ section }: { section: number }) {
  const media = section === 0;
  return (
    <View style={styles.category}>
      <Svg width={21} height={21} viewBox="0 0 24 24" accessible={false}>
        <G
          stroke={teal}
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          {media ? (
            <>
              <Path d="M4.8 2.5a10 10 0 0 0 0 14M19.2 2.5a10 10 0 0 1 0 14M7.6 5.5a6 6 0 0 0 0 8M16.4 5.5a6 6 0 0 1 0 8" />
              <Circle cx="12" cy="9.5" r="2" />
              <Path d="m8 22 4-10.5L16 22M9.6 18h4.8" />
            </>
          ) : (
            <Path d="M11 2.9q1-1.8 2 0l2.6 5.2 5.6.9q2 .3.6 1.8l-4.1 4 .9 5.7q.3 1.9-1.4 1L12 18.8l-5.2 2.7q-1.7.9-1.4-1l.9-5.7-4.1-4Q.8 9.3 2.8 9l5.6-.9Z" />
          )}
        </G>
      </Svg>
      <Text style={[s.label, { flexShrink: 1 }]}>
        {media ? 'MEDIA LEADER' : 'CULTURAL INFLUENCER'}
      </Text>
    </View>
  );
}

export function BirthdayBadge({ label }: { label: string | null }) {
  if (!label) return null;
  return (
    <View accessible accessibilityLabel={label} style={styles.pill}>
      <Svg width={17} height={17} viewBox="0 0 24 24" accessible={false}>
        <G
          stroke="#087342"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <Path d="M2 21h20M4 21v-9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9M4 15q2-2.5 4 0t4 0 4 0 4 0M7 10V7m5 3V7m5 3V7M7 3v.4M12 3v.4M17 3v.4" />
        </G>
      </Svg>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  category: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 18,
    backgroundColor: '#e1f5e9',
    marginTop: 3,
  },
  badgeText: {
    fontFamily: 'Bold',
    fontSize: 13,
    lineHeight: 18,
    color: '#086339',
    flexShrink: 1,
  },
});
