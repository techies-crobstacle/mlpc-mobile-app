import AsyncStorage from '@react-native-async-storage/async-storage';
import { Reading } from '../components/ui';
import { Journal, Notebook, PrayerTools } from '../components/Journal';
import { Welcome, ReadingOptions } from '../components/Welcome';
import { cacheDay, clearDay, getDay, type Groups } from '../utils/local';
import { mergeDay } from '../utils/notebook';
import { useWindowDimensions } from 'react-native';
import { Text } from '../components/ui';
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
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { onIdTokenChanged, type User } from 'firebase/auth';
import { auth } from '../firebaseconfig';
import { Account, Access } from '../components/Account';
import { Action, navy, s } from '../components/ui';
import { entries, sections, type Person } from '../utils/api';
import {
  calendarTitle,
  birthdayLabel,
  localDay,
  prompts,
  profileLink,
  shareText,
} from '../utils/calendar';

import { Feather } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { BirthdayBadge, CategoryLabel } from '../components/CalendarMarks';
import { Dawn } from '../components/Dawn';
import { Reminders, ProfileSettings, Giving } from '../components/Member';
import { observeUpdates } from '../utils/reminders';
import { initials } from '../utils/preferences';
import { teal, ink } from '../components/ui';
type Selection = {
  person: Person;
  section: number;
  day: string;
  origin?: 'journal';
};
type Screen =
  | 'calendar'
  | 'account'
  | 'profile'
  | 'giving'
  | 'alerts'
  | 'journal'
  | 'welcome';
const logo = require('../assets/images/logo2.png');

function Portrait({
  person,
  large = false,
}: {
  person: Person;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [person.imageUrl]);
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
function birthday(person: Person, today: string) {
  return birthdayLabel(
    person.birthdayMonthDay ?? person.birthdayOn?.slice(5),
    today,
  );
}
function Profile({ selection }: { selection: Selection }) {
  const { person, section } = selection;
  const prayer = prompts(person.name, section === 0);
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    const update = () => setToday(localDay(new Date()));
    const timer = setInterval(update, 60000);
    const listener = AppState.addEventListener('change', update);
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, []);
  const link = profileLink(person.imdbUrl);
  return (
    <View style={s.panel}>
      <CategoryLabel section={section} />
      <Portrait person={person} large />
      <Text accessibilityRole="header" style={s.title}>
        {person.name}
      </Text>
      <Text style={s.body}>{person.description}</Text>
      <BirthdayBadge label={birthday(person, today)} />
      <PrayerTools person={person} day={selection.day} section={section} />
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
      <Text style={[s.body, { fontFamily: 'Bold', color: ink }]}>
        {prayer.opening}
      </Text>
      {prayer.points.map((point: string, i: number) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <Text style={[s.label, { paddingTop: 3 }]}>
            {'0' + (i + 1) + '.'}
          </Text>
          <Text style={[s.body, { flex: 1 }]}>{point}</Text>
        </View>
      ))}
      <View
        style={{ padding: 15, borderRadius: 15, backgroundColor: '#edf6ef' }}
      >
        <Text style={[s.body, { color: ink }]}>{prayer.closing}</Text>
      </View>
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
  const [results, setResults] = useState<Groups>([]);
  const [displayDay, display] = useState('');
  const [source, status] = useState('');
  const [offline, localOnly] = useState(false);
  const [available, stored] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const stack = width < 355 || fontScale > 1.22;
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
    display(day);
    status('');
    stored(false);
    const wait = setTimeout(() => setSlow(true), 4500);
    async function refreshData() {
      const previous = await getDay(user.uid, day).catch(() => null);
      if (!current) return;
      if (previous) {
        setResults(previous);
        stored(true);
        status(
          offline
            ? 'Reading today’s offline copy.'
            : 'Showing the saved copy while we check for updates.',
        );
        setLoading(false);
      }
      if (offline && previous) return;
      let denied = false;
      const fresh = await Promise.all(
        sections.map((section) =>
          entries(user, section.path, day).catch((e) => {
            if (
              e?.code === 'access-denied' ||
              [
                'auth/user-disabled',
                'auth/user-token-expired',
                'auth/invalid-user-token',
              ].includes(e?.code)
            )
              denied = true;
            return null;
          }),
        ),
      );
      if (!current || auth.currentUser?.uid !== user.uid) return;
      setLoading(false);
      if (denied) {
        setResults([]);
        stored(false);
        status('Please sign out and sign back in to refresh access.');
        void clearDay(user.uid).catch(() => {});
        return;
      }
      const groups: Groups = mergeDay(fresh, previous);
      setResults(groups);
      const missing = fresh.includes(null);
      status(
        missing && previous
          ? 'Couldn’t refresh everything. Showing saved entries where available.'
          : '',
      );
      if (fresh.some((g) => g !== null)) {
        try {
          await cacheDay(user.uid, day, groups);
          if (current) stored(true);
        } catch {
          if (current)
            status('Couldn’t save an offline copy. Check available space.');
        }
      }
    }
    void refreshData().finally(() => clearTimeout(wait));
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [user, day, refresh, offline]);
  const reload = () => {
    if (offline) localOnly(false);
    else setRefresh((v) => v + 1);
  };
  return (
    <ScrollView
      contentContainerStyle={s.page}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={reload} />
      }
    >
      <Dawn
        title={calendarTitle}
        caption={date
          .toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })
          .toUpperCase()}
        onBell={onBell}
      />
      {!!source && (
        <View style={{ gap: 8 }}>
          <Text accessibilityLiveRegion="polite" style={s.body}>
            {source}
          </Text>
          <Action label="Refresh online" quiet onPress={reload} />
        </View>
      )}
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        <Text accessibilityRole="header" style={s.lead}>
          Today pray for
        </Text>
        <Text style={s.body}>
          {loading || displayDay !== day || results.includes(null)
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
      {displayDay === day &&
        results.map((group, i) => (
          <View key={sections[i].path} style={{ gap: 12 }}>
            {!group || group.length === 0 ? (
              <View style={s.panel}>
                <CategoryLabel section={i} />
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
                    sections[i].label +
                    '. Pray for ' +
                    person.name +
                    '. ' +
                    person.description +
                    (birthday(person, day) ? '. ' + birthday(person, day) : '')
                  }
                  onPress={() => onSelect({ section: i, person, day })}
                  style={({ pressed }) => [
                    s.panel,
                    {
                      padding: 16,
                      gap: 13,
                      backgroundColor: pressed ? '#e9f3ee' : 'white',
                    },
                  ]}
                >
                  <CategoryLabel section={i} />
                  <View
                    style={[
                      s.row,
                      { gap: 14 },
                      stack && {
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                      },
                    ]}
                  >
                    <Portrait key={person.imageUrl} person={person} />
                    <View style={[{ gap: 4 }, !stack && { flex: 1 }]}>
                      <Text style={[s.title, { fontSize: 21, lineHeight: 28 }]}>
                        {person.name}
                      </Text>
                      <Text numberOfLines={stack ? 4 : 2} style={s.body}>
                        {person.description}
                      </Text>
                      <BirthdayBadge label={birthday(person, day)} />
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
      {available && !offline && !source && (
        <Pressable
          accessibilityRole="button"
          onPress={() => localOnly(true)}
          style={{ padding: 14 }}
        >
          <Text style={s.link}>Read today’s offline copy</Text>
        </Pressable>
      )}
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
  const [size, scale] = useState(1);
  const [intro, first] = useState<boolean | null>(null);
  const choose = (v: number) => {
    scale(v);
    void AsyncStorage.setItem('mlpc/size', String(v)).catch(() => {});
  };
  useEffect(() => {
    AsyncStorage.multiGet(['mlpc/size', 'mlpc/welcome1'])
      .then(([[, v], [, done]]) => {
        if ([1, 1.15, 1.3].includes(Number(v))) scale(Number(v));
        first(done !== 'yes');
      })
      .catch(() => first(true));
  }, []);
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
            .catch(async (error) => {
              const offline =
                error?.code === 'auth/network-request-failed' &&
                next.emailVerified &&
                !!(await getDay(next.uid, localDay(new Date())).catch(
                  () => null,
                ));
              if (auth.currentUser === next) setVerified(offline);
            });
        } else setVerified(false);
        if (!next) {
          setScreen('calendar');
          setSelection(null);
        }
      }),
    [],
  );
  const finish = () => {
    first(false);
    setScreen('calendar');
    void AsyncStorage.setItem('mlpc/welcome1', 'yes').catch(() => {});
  };
  const back = useCallback(() => {
    if (screen === 'calendar') return false;
    setScreen(
      screen === 'profile' && selection?.origin === 'journal'
        ? 'journal'
        : screen === 'welcome' || screen === 'giving'
          ? 'account'
          : 'calendar',
    );
    return true;
  }, [screen, selection]);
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
  if ((!loaded && !fontError) || user === undefined || intro === null)
    return (
      <View style={[s.root, { justifyContent: 'center' }]}>
        <ActivityIndicator color={teal} />
      </View>
    );
  const signedIn = user && verified;
  const tabs = [
    ['calendar', 'Today', 'sunrise'],
    ['journal', 'Journal', 'book-open'],
    ['alerts', 'Reminders', 'bell'],
    ['account', 'Profile', 'user'],
  ] as const;
  const guide = signedIn && (intro || screen === 'welcome');
  return (
    <Reading.Provider value={size}>
      <SafeAreaView style={s.root}>
        <Notebook
          key={signedIn ? user.uid : 'out'}
          uid={signedIn ? user.uid : ''}
        >
          {signedIn && !guide && (
            <View style={[s.bar, { minHeight: 48 }]}>
              {screen === 'profile' ? (
                <Pressable
                  style={s.row}
                  onPress={back}
                  accessibilityRole="button"
                  hitSlop={12}
                >
                  <Feather name="arrow-left" size={21} color={ink} />
                  <Text style={s.lead}>
                    {selection?.origin === 'journal' ? 'Journal' : 'Today'}
                  </Text>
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
          {guide ? (
            <ScrollView contentContainerStyle={s.page}>
              <Welcome start={finish} size={size} select={choose} />
            </ScrollView>
          ) : user && verified && screen === 'calendar' ? (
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
              {!signedIn && <Dawn title={calendarTitle} caption="MLPC" />}
              {signedIn && screen !== 'profile' && (
                <Text accessibilityRole="header" style={s.title}>
                  {screen === 'journal'
                    ? 'Prayer journal'
                    : screen === 'giving'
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
              ) : screen === 'journal' ? (
                <Journal
                  today={() => setScreen('calendar')}
                  open={(e) => {
                    if (e.person) {
                      setSelection({
                        person: e.person,
                        section: e.section,
                        day: e.day,
                        origin: 'journal',
                      });
                      setScreen('profile');
                    }
                  }}
                />
              ) : screen === 'alerts' ? (
                <Reminders user={user} />
              ) : screen === 'giving' &&
                process.env.EXPO_PUBLIC_MLPC_GIVING_PREVIEW === 'true' ? (
                <Giving user={user} />
              ) : screen === 'account' ? (
                <>
                  <View style={s.panel}>
                    <ReadingOptions size={size} select={choose} />
                    <Action
                      label="How MLPC works"
                      quiet
                      onPress={() => setScreen('welcome')}
                    />
                    {process.env.EXPO_PUBLIC_MLPC_GIVING_PREVIEW === 'true' && (
                      <Action
                        label="Giving"
                        quiet
                        onPress={() => setScreen('giving')}
                      />
                    )}
                  </View>
                  <ProfileSettings user={user} />
                </>
              ) : (
                selection && <Profile selection={selection} />
              )}
            </ScrollView>
          )}
          {signedIn && !guide && (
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
                  screen === id ||
                  (screen === 'profile' &&
                    id === (selection?.origin || 'calendar')) ||
                  (id === 'account' && screen === 'giving');
                const color = active ? teal : '#536967';
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="tab"
                    accessibilityLabel={label}
                    accessibilityState={{ selected: active }}
                    onPress={() => setScreen(id)}
                    style={{
                      flex: 1,
                      gap: 3,
                      alignItems: 'center',
                      minHeight: 54,
                    }}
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
        </Notebook>
      </SafeAreaView>
    </Reading.Provider>
  );
}
