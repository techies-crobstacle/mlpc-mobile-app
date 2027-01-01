import { Text } from './ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';
import { startActivityAsync } from 'expo-intent-launcher';
import { sendEmailVerification, type User } from 'firebase/auth';
import { auth } from '../firebaseconfig';
import { checkVerification, secondsLeft } from '../utils/verification';
import { Action, s } from './ui';

const sentUntil = new Map<string, number>();
export async function sendVerification(user: User) {
  if (secondsLeft(sentUntil.get(user.uid) || 0)) return;
  sentUntil.set(user.uid, Date.now() + 60000);
  try {
    await sendEmailVerification(user);
  } catch (error) {
    sentUntil.delete(user.uid);
    throw error;
  }
}

export function Verification({
  user,
  onVerified,
}: {
  user: User;
  onVerified: () => void;
}) {
  const [status, setStatus] = useState('');
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const remaining = () => secondsLeft(sentUntil.get(user.uid) || 0);
  const [seconds, setSeconds] = useState(remaining);
  const locked = useRef(false);
  const complete = useRef(onVerified);
  complete.current = onVerified;
  const check = useCallback(
    async (manual = false) => {
      if (locked.current || auth.currentUser !== user) return;
      locked.current = true;
      setChecking(true);
      setStatus('');
      try {
        const result = await checkVerification(
          user,
          () => auth.currentUser === user,
        );
        if (result === 'verified') {
          sentUntil.delete(user.uid);
          complete.current();
        } else if (result === 'refresh')
          setStatus(
            'Your email is verified. Check again in a moment to finish signing in.',
          );
        else if (result === 'pending' && manual)
          setStatus(
            'Still waiting for confirmation. Open the newest link in your email, then come back here.',
          );
      } catch {
        setStatus(
          'Unable to check your email status. Check your connection and try again.',
        );
      } finally {
        locked.current = false;
        setChecking(false);
      }
    },
    [user],
  );
  useEffect(() => {
    void check();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check(true);
    });
    const timer = setInterval(() => {
      setSeconds(secondsLeft(sentUntil.get(user.uid) || 0));
    }, 1000);
    const checkTimer = setInterval(() => {
      if (AppState.currentState === 'active') void check();
    }, 30000);
    return () => {
      listener.remove();
      clearInterval(timer);
      clearInterval(checkTimer);
    };
  }, [check, user]);
  async function openMail() {
    try {
      if (Platform.OS === 'android')
        await startActivityAsync('android.intent.action.MAIN', {
          category: 'android.intent.category.APP_EMAIL',
        });
      else await Linking.openURL('message://');
    } catch {
      setStatus(
        'Open your inbox in an email app or browser, then come back to MLPC.',
      );
    }
  }
  async function resend() {
    if (locked.current || remaining() || auth.currentUser !== user) return;
    locked.current = true;
    setSending(true);
    try {
      await sendVerification(user);
      setStatus('Email sent. Use the newest link in your inbox.');
    } catch {
      setStatus('We couldn’t send another email. Wait a minute and try again.');
      sentUntil.set(user.uid, Date.now() + 60000);
    } finally {
      setSeconds(remaining());
      locked.current = false;
      setSending(false);
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <Text style={s.body}>
        Open the link in your verification email. When you return, MLPC will
        check automatically and open your calendar.
      </Text>
      <Text style={s.body}>
        Can’t find it? Check Spam or Junk and search for “MLPC”.
      </Text>
      {Platform.OS !== 'web' && (
        <Action label="Open email app" onPress={openMail} />
      )}
      <Action
        quiet
        label={checking ? 'Checking…' : 'Check verification'}
        disabled={checking || sending}
        onPress={() => void check(true)}
      />
      <Action
        quiet
        label={
          sending
            ? 'Sending…'
            : seconds
              ? 'Resend in ' + seconds + 's'
              : 'Resend email'
        }
        disabled={checking || sending || seconds > 0}
        onPress={resend}
      />
      {!!status && (
        <Text accessibilityLiveRegion="polite" style={s.body}>
          {status}
        </Text>
      )}
    </View>
  );
}
