import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Image,
  ImageBackground,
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
import { localDay, prompts } from '../utils/calendar';

type Selection = { person: Person; section: number };
type Screen = 'calendar' | 'account' | 'profile' | 'prayer';
const logo = require('../assets/images/logo2.png');

function Portrait({ person }: { person: Person }) {
  const [failed, setFailed] = useState(false);
  if (!person.imageUrl || failed) return null;
  return (
    <Image
      source={{ uri: person.imageUrl }}
      accessibilityLabel={person.name}
      style={{
        height: 190,
        width: '100%',
        borderRadius: 12,
        backgroundColor: '#eef3f4',
      }}
      resizeMode="contain"
      onError={() => setFailed(true)}
    />
  );
}

function Calendar({
  user,
  onSelect,
}: {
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
      <Text style={[s.label, { color: '#9be1d6' }]}>
        {date
          .toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })
          .toUpperCase()}
      </Text>
      <Text style={[s.title, { color: 'white' }]}>Today’s prayer calendar</Text>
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
        <View key={sections[i].path} style={s.panel}>
          <Text style={s.label}>{sections[i].label.toUpperCase()}</Text>
          {group === null ? (
            <>
              <Text style={s.body}>
                We couldn’t load this section. Check your connection. If this
                continues, sign out and sign back in.
              </Text>
              <Action quiet label="Try again" onPress={reload} />
            </>
          ) : group.length === 0 ? (
            <Text style={s.body}>No entry has been scheduled for today.</Text>
          ) : (
            group.map((person) => (
              <View style={{ gap: 12 }} key={person.id}>
                <Portrait key={person.imageUrl} person={person} />
                <Text style={s.title}>{person.name}</Text>
                <Text numberOfLines={3} style={s.body}>
                  {person.description}
                </Text>
                <Action
                  label="Read more"
                  onPress={() => onSelect({ section: i, person })}
                />
              </View>
            ))
          )}
        </View>
      ))}
    </ScrollView>
  );
}

export default function Index() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [verified, setVerified] = useState(false);
  const [screen, setScreen] = useState<Screen>('calendar');
  const [selection, setSelection] = useState<Selection | null>(null);
  useEffect(
    () =>
      onIdTokenChanged(auth, (next: User | null) => {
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
    setScreen(screen === 'prayer' ? 'profile' : 'calendar');
    return true;
  }, [screen]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      back,
    );
    return () => subscription.remove();
  }, [back]);
  if (user === undefined)
    return (
      <View style={[s.root, { justifyContent: 'center' }]}>
        <ActivityIndicator color="white" />
      </View>
    );
  const signedIn = user && verified;
  return (
    <ImageBackground
      source={
        signedIn
          ? require('../assets/images/3.jpg')
          : require('../assets/images/Login_Signup_Forgot BG.jpg')
      }
      style={s.root}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(8,36,57,0.80)' }}>
        {signedIn && (
          <View style={s.bar}>
            <Pressable
              accessibilityRole="button"
              disabled={screen === 'calendar'}
              onPress={back}
              hitSlop={10}
            >
              <Text style={[s.lead, { color: 'white' }]}>
                {screen === 'calendar' ? 'MLPC' : '‹  Back'}
              </Text>
            </Pressable>
            {screen !== 'account' && (
              <Pressable
                accessibilityRole="button"
                hitSlop={10}
                onPress={() => setScreen('account')}
              >
                <Text style={[s.link, { color: 'white' }]}>Account</Text>
              </Pressable>
            )}
          </View>
        )}
        {user && verified && screen === 'calendar' ? (
          <Calendar
            user={user}
            onSelect={(value) => {
              setSelection(value);
              setScreen('profile');
            }}
          />
        ) : (
          <ScrollView
            key={screen}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.page}
          >
            {!signedIn && (
              <View style={{ alignItems: 'center', gap: 12 }}>
                <Image
                  source={logo}
                  style={{
                    height: 86,
                    width: 86,
                    borderRadius: 20,
                    backgroundColor: 'white',
                  }}
                />
                <Text
                  style={[s.title, { color: 'white', textAlign: 'center' }]}
                >
                  Media Leader Prayer Calendar
                </Text>
              </View>
            )}
            {!user ? (
              <Access />
            ) : !verified || screen === 'account' ? (
              <Account user={user} onVerified={() => setVerified(true)} />
            ) : (
              selection && (
                <View style={s.panel}>
                  <Text style={s.label}>
                    {screen === 'profile'
                      ? sections[selection.section].label.toUpperCase()
                      : 'PRAYER POINTS'}
                  </Text>
                  <Text style={s.title}>{selection.person.name}</Text>
                  {screen === 'profile' ? (
                    <>
                      <Portrait person={selection.person} />
                      <Text style={s.body}>{selection.person.description}</Text>
                      <Action
                        label="Prayer points"
                        onPress={() => setScreen('prayer')}
                      />
                    </>
                  ) : (
                    <>
                      {prompts(
                        selection.person.name,
                        selection.section === 0,
                      ).map((point: string, i: number) => (
                        <View key={point} style={{ gap: 6 }}>
                          <Text style={s.label}>0{i + 1}</Text>
                          <Text style={s.body}>{point}</Text>
                        </View>
                      ))}
                      <Action
                        label="Back to today"
                        onPress={() => setScreen('calendar')}
                      />
                    </>
                  )}
                </View>
              )
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </ImageBackground>
  );
}
