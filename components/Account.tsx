import { useState } from 'react';
import { Alert, Linking, Text, View, Platform } from 'react-native';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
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
        setNotice('Check your inbox for a password reset link.');
      } else {
        const { user } = await createUserWithEmailAndPassword(
          auth,
          address,
          password,
        );
        await sendEmailVerification(user).catch(() =>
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
}: {
  user: User;
  onVerified: () => void;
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
  async function erase() {
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email!, password),
    );
    await removeAccount(user);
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
    Alert.alert('Delete this account?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => run(erase) },
    ]);
  }
  return (
    <View style={s.panel}>
      <Text style={s.title}>
        {deleting
          ? 'Delete account'
          : user.emailVerified
            ? 'Your account'
            : 'Verify your email'}
      </Text>
      <Text style={s.body}>{user.email}</Text>
      {deleting ? (
        <>
          <Text style={s.body}>
            This permanently removes your MLPC login and profile, including any
            name, phone number and country previously saved. Enter your password
            to continue.
          </Text>
          <Field
            label="Current password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <Action
            danger
            label="Delete permanently"
            disabled={!password || busy}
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
          {!user.emailVerified && (
            <>
              <Text style={s.body}>
                Open the verification link in your email, then return here to
                continue.
              </Text>
              <Action
                label="I verified my email"
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    await user.reload();
                    if (user.emailVerified) {
                      const { claims } = await user.getIdTokenResult(true);
                      if (claims.email_verified === true) onVerified();
                      else
                        setNotice(
                          'Your email was verified. Please sign out and sign back in to finish.',
                        );
                    } else
                      setNotice(
                        'We haven’t received confirmation yet. Check your inbox or spam folder.',
                      );
                  })
                }
              />
              <Action
                quiet
                label="Resend email"
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    await sendEmailVerification(user);
                    setNotice('Verification link sent.');
                  })
                }
              />
            </>
          )}
          <Privacy />
          <Action
            label="Sign out"
            disabled={busy}
            onPress={() => run(() => signOut(auth))}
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
