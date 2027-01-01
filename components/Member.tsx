import { useEffect, useState } from 'react';
import {
  Text,
  Pressable,
  View,
  Switch,
  Linking,
  Alert,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  verifyBeforeUpdateEmail,
  type User,
} from 'firebase/auth';
import { randomUUID } from 'expo-crypto';
import { request } from '../utils/api';
import { clockLabel, initials } from '../utils/preferences';
import {
  preferences,
  daily,
  updates,
  type Preferences,
} from '../utils/reminders';
import { Action, Field, s, teal, ink } from './ui';
import { Account } from './Account';
function Row({
  label,
  detail,
  value,
  disabled,
  onChange,
}: {
  label: string;
  detail: string;
  value: boolean;
  disabled: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={s.lead}>{label}</Text>
        <Text style={s.body}>{detail}</Text>
      </View>
      <Switch
        disabled={disabled}
        accessibilityLabel={label}
        trackColor={{ true: teal }}
        value={value}
        onValueChange={onChange}
      />
    </View>
  );
}
export function Reminders({ user }: { user: User }) {
  const [p, set] = useState<Preferences>(),
    [busy, wait] = useState(false),
    [error, fail] = useState('');
  const [time, change] = useState(480);
  useEffect(() => {
    preferences(user)
      .then((v) => {
        set(v);
        change(v.hour * 60 + v.minute);
      })
      .catch(() => fail('Could not load your preferences.'));
  }, [user]);
  async function run(fn: () => Promise<Preferences>) {
    if (busy) return;
    wait(true);
    fail('');
    try {
      set(await fn());
    } catch (e) {
      fail(
        e instanceof Error && e.message.startsWith('Allow notifications')
          ? e.message
          : 'Could not update notifications. Check your connection and try again.',
      );
    } finally {
      wait(false);
    }
  }
  if (Platform.OS !== 'android')
    return (
      <Text style={s.body}>
        Open the Android app to choose reminders on your phone.
      </Text>
    );
  const h = Math.floor(time / 60),
    m = time % 60;
  return (
    <>
      <View style={s.panel}>
        <Row
          label="Daily prayer"
          detail="A reminder at your local time, even when offline."
          value={!!p?.daily}
          disabled={!p || busy}
          onChange={(enabled) => run(() => daily(user, enabled, h, m))}
        />
        <View
          style={[
            s.row,
            { backgroundColor: '#F2F6EF', padding: 10, borderRadius: 18 },
          ]}
        >
          {[-1, 1].map((n, i) => (
            <View key={n} style={[s.row, !i && { flex: 1 }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  i ? '15 minutes later' : '15 minutes earlier'
                }
                disabled={busy}
                onPress={() => change((t) => (1440 + t + n * 15) % 1440)}
                style={s.icon}
              >
                <Feather name={i ? 'plus' : 'minus'} size={21} color={teal} />
              </Pressable>
              {!i && (
                <Text
                  accessibilityLiveRegion="polite"
                  style={[
                    s.title,
                    { textAlign: 'center', flex: 1, fontSize: 23 },
                  ]}
                >
                  {clockLabel(h, m)}
                </Text>
              )}
            </View>
          ))}
        </View>
        {p?.daily && time !== p.hour * 60 + p.minute && (
          <Action
            disabled={busy}
            label="Save new time"
            onPress={() => run(() => daily(user, true, h, m))}
          />
        )}
        {p?.daily && (
          <Text style={s.body}>
            Scheduled for {clockLabel(p.hour, p.minute)} every day.
          </Text>
        )}
      </View>
      <View style={s.panel}>
        <Row
          label="Announcements"
          detail="Receive updates from the MLPC team. This registers this device with MLPC."
          value={!!p?.token}
          disabled={!p || busy}
          onChange={(enabled) => run(() => updates(user, enabled))}
        />
      </View>
      {busy && <Text style={s.body}>Saving…</Text>}
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Action
        quiet
        label="Android notification settings"
        onPress={() => Linking.openSettings()}
      />
      <Text style={s.body}>
        Both options are off by default. Signing out clears the settings on this
        device.
      </Text>
    </>
  );
}
export function ProfileSettings({ user }: { user: User }) {
  const [open, toggle] = useState(false),
    [editEmail, changeEmail] = useState(false);
  const [name, setName] = useState(''),
    [country, setCountry] = useState(''),
    [loaded, ready] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [note, setNote] = useState(''),
    [revision, retry] = useState(0);
  const [email, to] = useState(''),
    [password, enter] = useState('');
  const hasPassword = user.providerData.some(
    (p) => p.providerId === 'password',
  );
  useEffect(() => {
    let current = true;
    fail('');
    request(user, '/me/profile')
      .then(({ profile }) => {
        if (current) {
          setName(profile.fullname);
          setCountry(profile.country);
          ready(true);
        }
      })
      .catch(() => {
        if (current)
          fail('Could not load your profile. Try again before editing.');
      });
    return () => {
      current = false;
    };
  }, [user, revision]);
  async function update() {
    if (!loaded || busy) return;
    fail('');
    setNote('');
    wait(true);
    try {
      const { profile } = await request(user, '/me/profile', 'PUT', {
        fullname: name,
        country,
      });
      setName(profile.fullname);
      setCountry(profile.country);
      setNote('Profile saved.');
    } catch {
      fail('Unable to save your profile. Try again.');
    } finally {
      wait(false);
    }
  }
  async function updateEmail() {
    if (busy || !user.email) return;
    wait(true);
    fail('');
    setNote('');
    try {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, password),
      );
      await verifyBeforeUpdateEmail(user, email.trim());
      setNote(
        'Check your new address for the confirmation link. After verification, sign in with that address.',
      );
      changeEmail(false);
    } catch {
      fail('Check your password and the new email address, then try again.');
    } finally {
      wait(false);
      enter('');
    }
  }
  return (
    <>
      <View style={s.panel}>
        <View style={s.row}>
          <View
            style={[
              s.icon,
              {
                backgroundColor: '#deede4',
                width: 56,
                height: 56,
                borderRadius: 28,
              },
            ]}
          >
            <Text style={s.lead}>
              {initials(name || user.displayName || user.email || '')}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.lead}>
              {name.trim() || user.displayName || 'Your details'}
            </Text>
            <Text style={s.body}>{user.email}</Text>
          </View>
        </View>
        {loaded ? (
          <>
            <Field
              label="Full name"
              autoCapitalize="words"
              maxLength={100}
              value={name}
              onChangeText={(v) => {
                setName(v);
                setNote('');
              }}
            />
            <Field
              label="Country"
              autoCapitalize="words"
              maxLength={80}
              value={country}
              onChangeText={(v) => {
                setCountry(v);
                setNote('');
              }}
            />
            <Action disabled={busy} label="Save profile" onPress={update} />
          </>
        ) : !!error ? (
          <Action label="Retry" onPress={() => retry(revision + 1)} />
        ) : (
          <Text style={s.body}>Loading your profile…</Text>
        )}
        {hasPassword ? (
          <Action
            quiet
            label={editEmail ? 'Cancel email change' : 'Change email address'}
            onPress={() => {
              changeEmail(!editEmail);
              enter('');
              setNote('');
              fail('');
            }}
          />
        ) : (
          <Text style={s.body}>Your sign-in address is managed by Google.</Text>
        )}
        {editEmail && (
          <>
            <Field
              label="New email address"
              keyboardType="email-address"
              value={email}
              onChangeText={to}
            />
            <Field
              label="Current password"
              secureTextEntry
              value={password}
              onChangeText={enter}
            />
            <Action
              label="Verify new address"
              disabled={busy || !email.trim() || !password}
              onPress={updateEmail}
            />
          </>
        )}
        {!!error && <Text style={s.error}>{error}</Text>}
        {!!note && (
          <Text accessibilityLiveRegion="polite" style={s.body}>
            {note}
          </Text>
        )}
      </View>
      <Action
        quiet
        label={
          open ? 'Close account settings' : 'Account settings and sign out'
        }
        onPress={() => toggle(!open)}
      />
      {open && <Account user={user} verified onVerified={() => {}} />}
    </>
  );
}
type Receipt = {
  id: string;
  status: string;
  createdAt: string;
  amountMinor: number;
  currency: string;
};
const amount = (r: Receipt) =>
  r.currency + ' ' + (r.amountMinor / 100).toFixed(2);
export function Giving({ user }: { user: User }) {
  const [items, set] = useState<Receipt[]>([]),
    [mode, enable] = useState('loading'),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [value, choose] = useState('500'),
    [checkout, select] = useState<Receipt | null>(null),
    [rev, refresh] = useState(0);
  const [id, newId] = useState(() => randomUUID());
  useEffect(() => {
    let current = true;
    request(user, '/me/donations')
      .then((d) => {
        if (current) {
          set(d.items);
          enable(d.mode);
          fail('');
        }
      })
      .catch(() => {
        if (current) fail('Your donation history could not be loaded.');
      });
    return () => {
      current = false;
    };
  }, [user, rev]);
  async function run(outcome?: string) {
    if (busy || mode !== 'sandbox') return;
    wait(true);
    fail('');
    try {
      if (!checkout) {
        const r = await request(user, '/me/donations', 'POST', {
          id,
          amountMinor: Number(value) * 100,
        });
        select(r);
        newId(randomUUID());
      } else {
        const result = await request(
          user,
          '/me/donations/' + checkout.id + '/simulate',
          'POST',
          { outcome },
        );
        select(null);
        Alert.alert(
          'Test checkout',
          result.status === 'paid'
            ? 'Simulated gift recorded. No money was taken.'
            : 'Test checkout ' + result.status + '.',
        );
      }
      refresh((n) => n + 1);
    } catch {
      fail('Check the history before trying again.');
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <View style={s.panel}>
        <Feather name="heart" color={teal} size={28} />
        <Text style={s.lead}>Support MLPC</Text>
        {mode === 'sandbox' ? (
          <>
            <Text style={s.body}>
              Test checkout · No money will be charged.
            </Text>
            {checkout ? (
              <>
                <Text style={s.title}>{amount(checkout)}</Text>
                {['paid', 'failed', 'cancelled'].map((k, i) => (
                  <Action
                    key={k}
                    quiet={i > 0}
                    disabled={busy}
                    label={
                      [
                        'Simulate payment',
                        'Simulate failure',
                        'Cancel checkout',
                      ][i]
                    }
                    onPress={() => run(k)}
                  />
                ))}
              </>
            ) : (
              <>
                <Field
                  label="Test amount in INR"
                  value={value}
                  keyboardType="number-pad"
                  onChangeText={choose}
                  maxLength={6}
                />
                <Action
                  label="Review test gift"
                  disabled={
                    busy ||
                    !/^\d+$/.test(value) ||
                    Number(value) < 1 ||
                    Number(value) > 100000
                  }
                  onPress={() => run()}
                />
              </>
            )}
          </>
        ) : (
          <Text style={s.body}>
            {error && mode === 'loading'
              ? 'Availability unknown.'
              : mode === 'loading'
                ? 'Checking availability…'
                : 'Donations are not open yet. You can still share a prayer from today’s calendar.'}
          </Text>
        )}
      </View>
      {!!error && <Text style={s.error}>{error}</Text>}
      <View style={s.panel}>
        <Text style={s.lead}>Donation history</Text>
        {!items.length && !error && mode !== 'loading' && (
          <Text style={s.body}>No gifts recorded.</Text>
        )}
        {items.map((r) => (
          <View key={r.id} style={{ gap: 5 }}>
            <Text style={s.lead}>
              {amount(r)} · {r.status}
            </Text>
            <Text style={s.body}>
              {new Date(r.createdAt).toLocaleDateString()} · {r.id.slice(-8)}
            </Text>
            {r.status === 'pending' && !checkout && (
              <Action
                label="Resume test checkout"
                quiet
                onPress={() => select(r)}
              />
            )}
          </View>
        ))}
        <Action
          label="Refresh history"
          quiet
          onPress={() => refresh((n) => n + 1)}
        />
      </View>
    </>
  );
}
