import { Text, s } from './ui';
import { useState } from 'react';
import { View, Pressable, Image } from 'react-native';
import { Feather } from '@expo/vector-icons';

export function Dawn({
  title,
  caption,
  onBell,
}: {
  title: string;
  caption: string;
  onBell?: () => void;
}) {
  const [width, setWidth] = useState(340);
  const fontSize = Math.min(40, Math.max(22, Math.floor(width * 0.077)));
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        overflow: 'hidden',
        backgroundColor: '#004443',
        borderRadius: 25,
        minHeight: Math.min(340, width * 0.55),
        paddingHorizontal: Math.max(18, width * 0.06),
        paddingTop: 18,
        paddingBottom: Math.min(125, Math.max(68, width * 0.21)),
        gap: 10,
      }}
    >
      {/* Keep the supplied artwork's cream frame outside the rounded card. */}
      <Image
        source={require('../assets/images/india-calendar.png')}
        accessible={false}
        resizeMode="stretch"
        style={{
          position: 'absolute',
          left: '-4.6%',
          top: '-5.4%',
          width: '109.2%',
          height: '110.8%',
        }}
      />
      <Text
        style={[s.label, { color: '#ffdf9b', paddingRight: onBell ? 45 : 0 }]}
      >
        {caption}
      </Text>
      <Text
        accessibilityRole="header"
        accessibilityLabel={title}
        style={[
          s.title,
          {
            color: '#fff6e8',
            fontSize,
            lineHeight: Math.ceil(fontSize * 1.22),
          },
        ]}
      >
        {title.replace('Leader Prayer', 'Leader\nPrayer')}
      </Text>
      {onBell && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Prayer reminders"
          style={[
            s.icon,
            {
              position: 'absolute',
              top: 6,
              right: 9,
              backgroundColor: '#ffffff18',
            },
          ]}
          onPress={onBell}
        >
          <Feather name="bell" size={19} color="white" />
        </Pressable>
      )}
    </View>
  );
}
