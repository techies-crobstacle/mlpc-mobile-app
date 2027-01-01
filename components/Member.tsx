import { applicationId } from 'expo-application';
import { startActivityAsync } from 'expo-intent-launcher';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { words, patterns, type Pattern, type Tone } from '../utils/reminders';
import { Text } from './ui';
import { useEffect, useState } from 'react';
import {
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
function Options({
  options,
  value,
  onSelect,
  disabled,
}: {
  options: Record<string, string>;
  value: string;
  onSelect: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
      {Object.entries(options).map(([id, label]) => (
        <Pressable
          key={id}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityState={{ selected: value === id, disabled }}
          onPress={() => onSelect(id)}
          style={{
            minHeight: 48,
            justifyContent: 'center',
            backgroundColor: value === id ? teal : '#e2eee6',
            paddingHorizontal: 12,
            borderRadius: 16,
          }}
        >
          <Text
            style={[
              s.link,
              { fontSize: 14, color: value === id ? 'white' : teal },
            ]}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Reminders({ user }: { user: User }) {
  const [p, set] = useState<Preferences>(),
    [busy, wait] = useState(false),
    [error, fail] = useState('');
  const [time, change] = useState(480);
  const [repeat, setRepeat] = useState<Pattern>('daily'),
    [tone, setTone] = useState<Tone>('calm');
  useEffect(() => {
    preferences(user)
      .then((v) => {
        set(v);
        change(v.hour * 60 + v.minute);
        setRepeat(v.repeat || 'daily');
        setTone(v.tone || 'calm');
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
          label="Prayer reminder"
          detail="Use local time, even when offline."
          value={!!p?.daily}
          disabled={!p || busy}
          onChange={(enabled) =>
            run(() => daily(user, enabled, h, m, repeat, tone))
          }
        />
        <Pressable
          disabled={busy || !p}
          accessibilityRole="button"
          accessibilityLabel={'Choose time, ' + clockLabel(h, m)}
          style={[
            s.row,
            { backgroundColor: '#eff5ed', borderRadius: 16, padding: 16 },
          ]}
          onPress={() => {
            const date = new Date();
            date.setHours(h, m, 0, 0);
            DateTimePickerAndroid.open({
              mode: 'time',
              value: date,
              onChange: (event, v) => {
                if (v && event.type === 'set')
                  change(v.getHours() * 60 + v.getMinutes());
              },
            });
          }}
        >
          <Feather name="clock" size={22} color={teal} />
          <Text
            style={[s.title, { fontSize: 24, flex: 1, textAlign: 'center' }]}
          >
            {clockLabel(h, m)}
          </Text>
          <Feather name="edit-2" size={19} color={teal} />
        </Pressable>
        <Text style={s.label}>REPEAT</Text>
        <Options
          options={patterns}
          value={repeat}
          onSelect={(id) => setRepeat(id as Pattern)}
          disabled={!p || busy}
        />
        <Text style={s.label}>MESSAGE STYLE</Text>
        <Options
          options={{
            calm: 'Prayer',
            gratitude: 'Gratitude',
            discreet: 'Discreet',
          }}
          value={tone}
          onSelect={(id) => setTone(id as Tone)}
          disabled={!p || busy}
        />
        <View
          style={{
            gap: 5,
            backgroundColor: '#f5f5f1',
            padding: 14,
            borderRadius: 14,
          }}
        >
          <Text style={s.label}>LOCK SCREEN PREVIEW</Text>
          <Text style={s.lead}>{words[tone][0]}</Text>
          <Text style={s.body}>{words[tone][1]}</Text>
        </View>
        {p?.daily ? (
          time !== p.hour * 60 + p.minute ||
          tone !== (p.tone || 'calm') ||
          repeat !== (p.repeat || 'daily') ? (
            <Action
              label="Save changes"
              disabled={busy}
              onPress={() => run(() => daily(user, true, h, m, repeat, tone))}
            />
          ) : (
            <Text accessibilityLiveRegion="polite" style={s.body}>
              {patterns[repeat]} at {clockLabel(h, m)}. Android may delay alerts
              to save battery.
            </Text>
          )
        ) : (
          <Action
            disabled={busy || !p}
            label="Turn on prayer reminder"
            onPress={() => run(() => daily(user, true, h, m, repeat, tone))}
          />
        )}
        {!!p &&
          !p.daily &&
          (time !== 480 || tone !== 'calm' || repeat !== 'daily') && (
            <Action
              quiet
              disabled={busy}
              label="Restore defaults"
              onPress={() =>
                run(async () => {
                  const next = await daily(user, false, 8, 0, 'daily', 'calm');
                  change(480);
                  setTone('calm');
                  setRepeat('daily');
                  return next;
                })
              }
            />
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
        onPress={() =>
          void startActivityAsync(
            'android.settings.APP_NOTIFICATION_SETTINGS',
            { extra: { 'android.provider.extra.APP_PACKAGE': applicationId } },
          )
            .catch(() => Linking.openSettings())
            .catch(() =>
              fail(
                'Open Android Settings, choose Apps and select MLPC to manage notifications.',
              ),
            )
        }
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
