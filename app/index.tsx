import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Alert,
  Linking,
  Share,
  BackHandler,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { onIdTokenChanged, type User } from 'firebase/auth';
import { auth } from '../firebaseconfig';
import { Account, Access } from '../components/Account';
import { Action, navy, s } from '../components/ui';
import { entries, sections, type Person } from '../utils/api';
import { localDay, prompts, profileLink, shareText } from '../utils/calendar';

import { Feather } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { Dawn } from '../components/Dawn';
import { Reminders, ProfileSettings, Giving } from '../components/Member';
import { observeUpdates } from '../utils/reminders';
import { initials } from '../utils/preferences';
import { teal, ink } from '../components/ui';
type Selection = { person: Person; section: number };
type Screen = 'calendar' | 'account' | 'profile' | 'giving' | 'alerts';
const logo = require('../assets/images/logo2.png');

function Portrait({
  person,
  large = false,
}: {
  person: Person;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const size = large ? 104 : 72;
  if (!person.imageUrl || failed)
    return (
      <View
        style={[s.icon, { height: size, width: size, borderRadius: size / 2 }]}
      >
        <Text style={s.lead}>{initials(person.name)}</Text>
      </View>
    );
  return (
    <Image
      source={{ uri: person.imageUrl }}
      accessibilityLabel={person.name}
      style={{
        height: size,
        width: size,
        borderRadius: size / 2,
        backgroundColor: '#eef3f4',
        alignSelf: 'flex-start',
      }}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
}
function Profile({ selection }: { selection: Selection }) {
  const { person, section } = selection;
  const link = profileLink(person.imdbUrl);
  return (
    <View style={s.panel}>
      <Text style={s.label}>{sections[section].label.toUpperCase()}</Text>
      <Portrait person={person} large />
      <Text style={s.title}>{person.name}</Text>
      <Text style={s.body}>{person.description}</Text>
      {link && (
        <Action
          label="View profile on IMDb ↗"
          quiet
          onPress={() =>
            Linking.openURL(link).catch(() =>
              Alert.alert('Unable to open IMDb', 'Please try again later.'),
            )
          }
        />
      )}
      <Text style={[s.lead, { marginTop: 5 }]}>Prayer points</Text>
      {prompts(person.name, section === 0).map((point: string, i: number) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <Text style={[s.label, { paddingTop: 3 }]}>{'0' + (i + 1)}</Text>
          <Text style={[s.body, { flex: 1 }]}>{point}</Text>
        </View>
      ))}
      <Action
        label="Share prayer"
        onPress={() =>
          Share.share({ message: shareText(person, section === 0) }).catch(() =>
            Alert.alert('Sharing unavailable', 'Please try again.'),
          )
        }
      />
    </View>
  );
}

function Calendar({
  user,
  onSelect,
  onBell,
}: {
  onBell: () => void;
  user: User;
  onSelect: (selection: Selection) => void;
}) {
  const [results, setResults] = useState<(Person[] | null)[]>([]);
  const [refresh, setRefresh] = useState(0),
    [loading, setLoading] = useState(true);
  const [date, setDate] = useState(() => new Date());
  const day = localDay(date);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const update = () => setDate(new Date());
    const timer = setInterval(update, 60000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, []);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setSlow(false);
    setResults([]);
    const wait = setTimeout(() => setSlow(true), 4500);
    Promise.all(
      sections.map((section) =>
        entries(user, section.path, day).catch(() => null),
      ),
    ).then((data) => {
      if (current) {
        clearTimeout(wait);
        setResults(data);
        setLoading(false);
      }
    });
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [user, day, refresh]);
  const reload = () => setRefresh((v) => v + 1);
  return (
    <ScrollView
      contentContainerStyle={s.page}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={reload} />
      }
    >
      <Dawn
        title="Today’s prayers"
        caption={date
          .toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })
          .toUpperCase()}
        onBell={onBell}
      />
      <View style={s.row}>
        <Text style={s.lead}>People to pray for</Text>
        <Text style={s.body}>
          {loading
            ? ''
            : results.reduce(
                (count, items) => count + (items?.length || 0),
                0,
              ) + ' today'}
        </Text>
      </View>
      {loading && (
        <View style={s.panel}>
          <ActivityIndicator color={navy} />
          <Text style={s.body}>
            {slow
              ? 'The calendar is taking a little longer to open. Please stay connected.'
              : 'Loading today’s entries…'}
          </Text>
        </View>
      )}
      {results.map((group, i) => (
        <View key={sections[i].path} style={{ gap: 12 }}>
          {!group || group.length === 0 ? (
            <View style={s.panel}>
              <Text style={s.label}>{sections[i].label.toUpperCase()}</Text>
              <Text style={s.body}>
                {!group
                  ? 'This section couldn’t load. Please check your connection.'
                  : 'No entry is scheduled for today.'}
              </Text>
              {!group && <Action label="Try again" quiet onPress={reload} />}
            </View>
          ) : (
            group.map((person) => (
              <Pressable
                key={person.id}
                accessibilityRole="button"
                accessibilityLabel={
                  'Pray for ' + person.name + '. ' + person.description
                }
                onPress={() => onSelect({ section: i, person })}
                style={({ pressed }) => [
                  s.panel,
                  {
                    padding: 16,
                    gap: 13,
                    backgroundColor: pressed ? '#e9f3ee' : 'white',
                  },
                ]}
              >
                <View style={[s.row, { justifyContent: 'flex-start', gap: 7 }]}>
                  <Feather
                    name={i ? 'music' : 'film'}
                    size={14}
                    color={i ? '#94521b' : teal}
                  />
                  <Text style={[s.label, { color: i ? '#94521b' : teal }]}>
                    {i ? 'CULTURAL INFLUENCER' : 'MEDIA LEADER'}
                  </Text>
                </View>
                <View style={[s.row, { gap: 14 }]}>
                  <Portrait key={person.imageUrl} person={person} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[s.title, { fontSize: 21, lineHeight: 28 }]}>
                      {person.name}
                    </Text>
                    <Text numberOfLines={2} style={s.body}>
                      {person.description}
                    </Text>
                  </View>
                  <Feather name="chevron-right" color={teal} size={21} />
                </View>
                <View
                  style={[
                    s.row,
                    {
                      borderTopWidth: 1,
                      borderColor: '#edf0ea',
                      paddingTop: 10,
                    },
                  ]}
                >
                  <Text style={[s.link, { fontSize: 14 }]}>
                    View prayer points
                  </Text>
                  <Feather name="arrow-right" color={teal} size={17} />
                </View>
              </Pressable>
            ))
          )}
        </View>
      ))}
    </ScrollView>
  );
}

export default function Index() {
  const [loaded, fontError] = useFonts({
    Body: require('@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf'),
    Bold: require('@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf'),
    Lora: require('@expo-google-fonts/lora/600SemiBold/Lora_600SemiBold.ttf'),
    ...Feather.font,
  });
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [verified, setVerified] = useState(false);
  const [screen, setScreen] = useState<Screen>('calendar');
  const [selection, setSelection] = useState<Selection | null>(null);
  useEffect(
    () =>
      onIdTokenChanged(auth, (next: User | null) => {
        if (!next?.emailVerified) setVerified(false);
        setUser(next);
        if (next) {
          next
            .getIdTokenResult()
            .then((result) => {
              if (auth.currentUser === next)
                setVerified(result.claims.email_verified === true);
            })
            .catch(() => {
              if (auth.currentUser === next) setVerified(false);
            });
        } else setVerified(false);
        if (!next) {
          setScreen('calendar');
          setSelection(null);
        }
      }),
    [],
  );
  const back = useCallback(() => {
    if (screen === 'calendar') return false;
    setScreen('calendar');
    return true;
  }, [screen]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      back,
    );
    return () => subscription.remove();
  }, [back]);
  useEffect(() => {
    if (user && verified)
      return observeUpdates(user, () => setScreen('calendar'));
  }, [user, verified]);
  if ((!loaded && !fontError) || user === undefined)
    return (
      <View style={[s.root, { justifyContent: 'center' }]}>
        <ActivityIndicator color={teal} />
      </View>
    );
  const signedIn = user && verified;
  const allTabs = [
    ['calendar', 'Today', 'sunrise'],
    ['alerts', 'Reminders', 'bell'],
    ['giving', 'Giving', 'heart'],
    ['account', 'Profile', 'user'],
  ] as const;
  const tabs = allTabs.filter(
    ([id]) =>
      id !== 'giving' || process.env.EXPO_PUBLIC_MLPC_GIVING_PREVIEW === 'true',
  );
  return (
    <SafeAreaView style={s.root}>
      {signedIn && (
        <View style={[s.bar, { minHeight: 48 }]}>
          {screen === 'profile' ? (
            <Pressable
              style={s.row}
              onPress={back}
              accessibilityRole="button"
              hitSlop={12}
            >
              <Feather name="arrow-left" size={21} color={ink} />
              <Text style={s.lead}>Today</Text>
            </Pressable>
          ) : (
            <View style={s.row}>
              <Image
                source={logo}
                style={{ height: 31, width: 31, borderRadius: 10 }}
              />
              <Text style={[s.lead, { letterSpacing: 1 }]}>MLPC</Text>
            </View>
          )}
          <Pressable
            accessibilityLabel="Open my profile"
            accessibilityRole="button"
            style={[s.icon, { width: 38, height: 38 }]}
            hitSlop={8}
            onPress={() => setScreen('account')}
          >
            <Text style={[s.lead, { fontSize: 15, color: teal }]}>
              {initials(user.displayName || user.email || '')}
            </Text>
          </Pressable>
        </View>
      )}
      {user && verified && screen === 'calendar' ? (
        <Calendar
          user={user}
          onBell={() => setScreen('alerts')}
          onSelect={(value) => {
            setSelection(value);
            setScreen('profile');
          }}
        />
      ) : (
        <ScrollView
          key={screen}
          contentContainerStyle={s.page}
          keyboardShouldPersistTaps="handled"
        >
          {!signedIn && (
            <Dawn title="Media Leader Prayer Calendar" caption="MLPC" />
          )}
          {signedIn && screen !== 'profile' && (
            <Text style={s.title}>
              {screen === 'giving'
                ? 'Giving'
                : screen === 'alerts'
                  ? 'Reminders'
                  : 'My profile'}
            </Text>
          )}
          {!user ? (
            <Access />
          ) : !verified ? (
            <Account
              key={user.uid}
              user={user}
              verified={false}
              onVerified={() => {
                if (auth.currentUser === user) {
                  setVerified(true);
                  setScreen('calendar');
                }
              }}
            />
          ) : screen === 'alerts' ? (
            <Reminders user={user} />
          ) : screen === 'giving' ? (
            <Giving user={user} />
          ) : screen === 'account' ? (
            <ProfileSettings user={user} />
          ) : (
            selection && <Profile selection={selection} />
          )}
        </ScrollView>
      )}
      {signedIn && (
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: 'white',
            borderTopWidth: 1,
            borderColor: '#e0e7df',
            paddingVertical: 7,
          }}
        >
          {tabs.map(([id, label, icon]) => {
            const active =
              screen === id || (screen === 'profile' && id === 'calendar');
            const color = active ? teal : '#536967';
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setScreen(id)}
                style={{ flex: 1, gap: 3, alignItems: 'center', minHeight: 54 }}
              >
                <View
                  style={{
                    backgroundColor: active ? '#ddf0e4' : 'transparent',
                    paddingHorizontal: 17,
                    paddingVertical: 5,
                    borderRadius: 20,
                  }}
                >
                  <Feather name={icon} size={20} color={color} />
                </View>
                <Text
                  style={{
                    fontFamily: active ? 'Bold' : 'Body',
                    fontSize: 12,
                    color,
                    textAlign: 'center',
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </SafeAreaView>
  );
}
