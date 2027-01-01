import { clearBook, clearDay } from '../utils/local';
import { Text } from './ui';
import { useState } from 'react';
import { google } from '../utils/google';
import { stopPreferences } from '../utils/reminders';
import { Alert, Image, Pressable, Linking, View, Platform } from 'react-native';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { Verification, sendVerification } from './Verification';
import { auth } from '../firebaseconfig';
import { removeAccount, website } from '../utils/api';
import { Action, Field, s } from './ui';

const messages: Record<string, string> = {
  'auth/invalid-email': 'Check your email address.',
  'auth/invalid-credential': 'Check your email and password.',
  'auth/wrong-password': 'Check your password.',
  'auth/weak-password':
    'Choose a stronger password with at least 8 characters.',
  'auth/email-already-in-use': 'Try signing in or resetting your password.',
  'auth/too-many-requests':
    'Too many attempts. Please wait before trying again.',
  'auth/network-request-failed': 'Check your connection and try again.',
};
function message(e: unknown) {
  return (
    messages[(e as { code?: string })?.code || ''] ||
    'We couldn’t complete that request. Please try again.'
  );
}
function Privacy() {
  return (
    <Text
      accessibilityRole="link"
      style={[s.link, { paddingVertical: 12 }]}
      onPress={() =>
        Linking.openURL(website + '/privacy').catch(() =>
          Alert.alert('Privacy policy', website + '/privacy'),
        )
      }
    >
      Privacy policy
    </Text>
  );
}
export function Access() {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  function change(value: typeof mode) {
    setMode(value);
    setError('');
    setNotice('');
    setPassword('');
  }
  async function submit() {
    if (busy) return;
    const address = email.trim();
    setError('');
    setNotice('');
    if (!address || (mode !== 'reset' && !password))
      return setError('Fill in the fields above.');
    if (mode === 'signup' && password.length < 8)
      return setError('Use at least 8 characters.');
    setBusy(true);
    try {
      if (mode === 'login')
        await signInWithEmailAndPassword(auth, address, password);
      else if (mode === 'reset') {
        await sendPasswordResetEmail(auth, address);
        change('login');
        setNotice('Check your inbox or spam folder for a password reset link.');
      } else {
        const { user } = await createUserWithEmailAndPassword(
          auth,
          address,
          password,
        );
        await sendVerification(user).catch(() =>
          Alert.alert(
            'Verification email not sent',
            'Tap Resend email to try again.',
          ),
        );
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={s.panel}>
      <Text style={s.title}>
        {mode === 'signup'
          ? 'Create an account'
          : mode === 'reset'
            ? 'Reset password'
            : 'Sign in'}
      </Text>
      {mode === 'signup' && (
        <Text style={s.body}>
          We use your email to sign you in and help you recover your account.
          Please read our privacy policy below.
        </Text>
      )}
      {mode !== 'reset' && (
        <>
          <Pressable
            disabled={busy}
            accessibilityRole="button"
            onPress={async () => {
              setBusy(true);
              setError('');
              setNotice('');
              try {
                await google();
              } catch {
                setError(
                  'Could not sign in with Google. Try again or use your email.',
                );
              } finally {
                setBusy(false);
              }
            }}
            style={[
              s.action,
              {
                flexDirection: 'row',
                borderWidth: 1,
                borderColor: '#c4d1d2',
                backgroundColor: 'white',
                alignItems: 'center',
                gap: 12,
              },
            ]}
          >
            <Image
              source={require('../assets/images/google.png')}
              style={{ width: 20, height: 20 }}
              resizeMode="contain"
            />
            <Text style={[s.link, { color: '#183a3f' }]}>
              Continue with Google
            </Text>
          </Pressable>
          <Text style={[s.body, { textAlign: 'center', fontSize: 13 }]}>
            or use your email
          </Text>
        </>
      )}
      <Field
        label="Email address"
        keyboardType="email-address"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      {mode !== 'reset' && (
        <Field
          label={
            mode === 'signup' ? 'Password (8 or more characters)' : 'Password'
          }
          secureTextEntry
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={password}
          onChangeText={setPassword}
        />
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {!!notice && <Text style={s.body}>{notice}</Text>}
      <Action
        disabled={busy}
        onPress={submit}
        label={
          busy
            ? 'Please wait…'
            : mode === 'login'
              ? 'Sign in'
              : mode === 'signup'
                ? 'Create account'
                : 'Send reset link'
        }
      />
      <Action
        disabled={busy}
        quiet
        label={mode === 'login' ? 'Create account' : 'Back to sign in'}
        onPress={() => change(mode === 'login' ? 'signup' : 'login')}
      />
      {mode === 'login' && (
        <Text
          accessibilityRole="button"
          style={[s.link, { paddingTop: 10 }]}
          onPress={() => !busy && change('reset')}
        >
          Forgot password?
        </Text>
      )}
      <Privacy />
    </View>
  );
}
export function Account({
  user,
  onVerified,
  verified,
}: {
  user: User;
  onVerified: () => void;
  verified: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false),
    [password, setPassword] = useState('');
  const [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const googleOnly =
    user.providerData.some((p) => p.providerId === 'google.com') &&
    !user.providerData.some((p) => p.providerId === 'password');
  async function erase() {
    if (googleOnly) {
      if (!(await google(user))) return;
    } else
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email!, password),
      );
    await removeAccount(user);
    await Promise.all([clearBook(user.uid), clearDay(user.uid)]).catch(() =>
      Alert.alert(
        'Clear local data',
        'Your login was deleted. Clear MLPC storage on this device to remove remaining offline files.',
      ),
    );
    await stopPreferences(user, true).catch(() => {});
    await signOut(auth);
    Alert.alert(
      'Account deleted',
      'Your account and profile have been removed.',
    );
  }
  function confirmDeletion() {
    if (Platform.OS === 'web') {
      if (window.confirm('Permanently delete your MLPC account and profile?'))
        run(erase);
      return;
    }
    Alert.alert(
      'Delete this account?',
      'This also removes this phone’s journal and favourites. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => run(erase) },
      ],
    );
  }
  return (
    <View style={s.panel}>
      <Text style={s.title}>
        {deleting
          ? 'Delete account'
          : verified
            ? 'Your account'
            : 'Verify your email'}
      </Text>
      <Text style={s.body}>{user.email}</Text>
      {deleting ? (
        <>
          <Text style={s.body}>
            This permanently removes your MLPC login and profile, including any
            saved personal details and notification preferences.{' '}
            {googleOnly
              ? 'Confirm your Google account to continue.'
              : 'Enter your password to continue.'}
          </Text>
          {!googleOnly && (
            <Field
              label="Current password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          )}
          <Action
            danger
            label="Delete permanently"
            disabled={(!googleOnly && !password) || busy}
            onPress={confirmDeletion}
          />
          <Action
            quiet
            label="Cancel"
            disabled={busy}
            onPress={() => {
              setPassword('');
              setDeleting(false);
              setError('');
            }}
          />
        </>
      ) : (
        <>
          {!verified && <Verification user={user} onVerified={onVerified} />}
          <Privacy />
          <Action
            label="Sign out"
            disabled={busy}
            onPress={() =>
              run(async () => {
                await clearDay(user.uid).catch(() => {});
                await stopPreferences(user).catch(() =>
                  Alert.alert(
                    'Check your phone settings',
                    'We couldn’t confirm that alerts were removed. Turn notifications off for MLPC in Android Settings.',
                  ),
                );
                await signOut(auth);
              })
            }
          />
          <Action
            quiet
            label="Delete account"
            disabled={busy}
            onPress={() => {
              setError('');
              setNotice('');
              setDeleting(true);
            }}
          />
        </>
      )}
      {!!notice && <Text style={s.body}>{notice}</Text>}
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
    </View>
  );
}
