import { Text } from './ui';
import { View, Pressable } from 'react-native';
import Svg, { Path, Circle, Rect, G, Line } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { s } from './ui';
export function Dawn({
  title,
  caption,
  onBell,
}: {
  title: string;
  caption: string;
  onBell?: () => void;
}) {
  return (
    <View
      style={{
        overflow: 'hidden',
        backgroundColor: '#0c4142',
        borderRadius: 25,
        minHeight: 184,
        padding: 21,
        paddingBottom: 96,
        gap: 7,
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 176,
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 370 176"
          preserveAspectRatio="none"
        >
          {/* Fixed sky bands also work on older Android SVG renderers. */}
          <Rect width="370" height="176" fill="#0c4142" />
          {Array.from({ length: 60 }, (_, i) => {
            const f = Math.pow(i / 59, 2.4);
            const color = [12, 65, 66].map((c, j) =>
              Math.round(c + ([255, 198, 120][j] - c) * f),
            );
            return (
              <Rect
                key={i}
                x="0"
                y={i * 2}
                width="370"
                height="3"
                fill={'rgb(' + color.join(',') + ')'}
              />
            );
          })}
          {[59, 44, 33].map((r, i) => (
            <Circle
              key={i}
              cx="278"
              cy="123"
              r={r}
              fill="#ffde95"
              opacity=".13"
            />
          ))}
          <Circle cx="278" cy="123" r="24" fill="#ffe7a6" />
          <Path
            d="M0 98Q36 89 72 103T135 110Q183 84 217 107T279 131Q307 95 370 105V176H0Z"
            fill="#758e75"
          />
          <Path
            d="M0 104Q28 101 64 116T149 123Q194 108 238 128T310 125T370 108V176H0Z"
            fill="#447672"
          />
          <Path d="M0 131Q70 140 160 136T370 134V176H0Z" fill="#ffce84" />
          <Path
            d="M0 99Q52 112 93 126Q146 145 225 143Q207 151 140 155Q101 159 118 164L204 176H0Z"
            fill="#1d5954"
          />
          <Path
            d="M370 106Q347 111 315 130T225 150Q298 154 249 164L165 176H370Z"
            fill="#174b49"
          />
          <Path d="M0 133Q33 122 89 150T201 176H0Z" fill="#08383a" />
          <Path d="M370 136Q312 143 252 176H370Z" fill="#0a3639" />
          {[12, 21, 35, 47, 58, 96, 309, 329, 343, 353, 363].map((x, i) => {
            let y = x < 120 ? 110 + x * 0.34 : 128 - (x - 309) * 0.34;
            let h = 12 + ((i * 17) % 24);
            return (
              <G key={i} fill={x < 120 ? '#1d5954' : '#174b49'}>
                <Path
                  d={
                    'M' +
                    x +
                    ' ' +
                    (y - h) +
                    'l-6 ' +
                    h * 0.78 +
                    'h3l-6 ' +
                    h * 0.36 +
                    'h18l-6 -' +
                    h * 0.36 +
                    'h3Z'
                  }
                />
              </G>
            );
          })}
          {[0, 1, 2, 3].map((k) => (
            <Line
              key={k}
              x1={260 - k * 6}
              x2={287 - k * 8}
              y1={136 + k * 2.8}
              y2={136 + k * 2.8}
              stroke="#fff1b7"
              strokeWidth="1.1"
              opacity=".8"
            />
          ))}
          <Path
            d="M201 89q6 -1 9 4q1 -5 8 -7M229 78q4 0 6 3q2 -4 6 -5M178 99q4 -1 6 3q1 -4 6 -5"
            fill="none"
            stroke="#194746"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </Svg>
      </View>
      <Text
        style={[s.label, { color: '#ffdf9b', paddingRight: onBell ? 45 : 0 }]}
      >
        {caption}
      </Text>
      <Text
        style={[s.title, { color: '#fffdf4', fontSize: 29, lineHeight: 38 }]}
      >
        {title}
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
