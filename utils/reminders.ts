import { scheduleDays } from './notebook';
import * as N from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from 'firebase/auth';
import { request } from './api';

const key = (user: User) => 'mlpc/alerts/' + user.uid;
const dailyId = 'mlpc-daily';
export const words = {
  calm: ['Your daily prayer', 'Take a moment with today’s prayer calendar.'],
  gratitude: [
    'A moment of gratitude',
    'Think of one gift you noticed today. Open MLPC and pray for someone.',
  ],
  discreet: ['Your daily pause', 'Take a minute for yourself.'],
} as const;
export const patterns = {
  daily: 'Every day',
  weekdays: 'Weekdays',
  weekends: 'Weekends',
} as const;
export type Pattern = keyof typeof patterns;
export type Tone = keyof typeof words;

export type Preferences = {
  daily: boolean;
  repeat?: Pattern;
  tone?: Tone;
  hour: number;
  minute: number;
  token?: string;
};
export async function preferences(user: User): Promise<Preferences> {
  return (
    JSON.parse((await AsyncStorage.getItem(key(user))) || 'null') || {
      daily: false,
      hour: 8,
      minute: 0,
    }
  );
}
if (Platform.OS === 'android')
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
async function permission() {
  if (Platform.OS !== 'android')
    throw Error('Use the Android app to manage reminders.');
  for (const [id, name] of [
    ['mlpc-daily', 'Daily prayer'],
    ['mlpc-updates', 'MLPC announcements'],
  ])
    await N.setNotificationChannelAsync(id, {
      name,
      importance: N.AndroidImportance.DEFAULT,
    });
  const status = await N.getPermissionsAsync();
  if (!(
    status.granted ||
    (status.canAskAgain && (await N.requestPermissionsAsync()).granted)
  ))
    throw Error('Allow notifications in Android Settings, then try again.');
}
const save = async (user: User, value: Preferences) => {
  await AsyncStorage.setItem(key(user), JSON.stringify(value));
  return value;
};
async function cancelPrayer() {
  const scheduled = await N.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter(
        (n) =>
          n.identifier === dailyId || n.identifier.startsWith(dailyId + '-'),
      )
      .map((n) => N.cancelScheduledNotificationAsync(n.identifier)),
  );
}
async function schedule(p: Preferences) {
  const [title, body] = words[p.tone || 'calm'];
  for (const weekday of scheduleDays(p.repeat || 'daily')) {
    const time = { hour: p.hour, minute: p.minute, channelId: dailyId };
    await N.scheduleNotificationAsync({
      identifier: weekday ? dailyId + '-' + weekday : dailyId,
      content: { title, body, data: { screen: 'calendar' } },
      trigger: weekday
        ? { ...time, type: N.SchedulableTriggerInputTypes.WEEKLY, weekday }
        : { ...time, type: N.SchedulableTriggerInputTypes.DAILY },
    });
  }
}
export async function daily(
  user: User,
  enabled: boolean,
  hour: number,
  minute: number,
  repeat: Pattern,
  tone: Tone,
) {
  const prev = await preferences(user);
  const next = { ...prev, daily: enabled, hour, minute, repeat, tone };
  if (enabled) await permission();
  await cancelPrayer();
  try {
    if (enabled) await schedule(next);
    return await save(user, next);
  } catch (error) {
    await cancelPrayer();
    if (prev.daily) await schedule(prev);
    throw error;
  }
}
export async function updates(user: User, enabled: boolean, newToken?: string) {
  const prev = await preferences(user);
  if (enabled && !newToken) await permission();
  if (newToken && !prev.token) return prev;
  const token = enabled
    ? newToken || (await N.getDevicePushTokenAsync()).data
    : prev.token;
  if (token)
    await request(user, '/me/announcements', 'PUT', {
      enabled,
      token,
      previous: prev.token,
    });
  return save(user, { ...prev, token: enabled ? token : undefined });
}
export function observeUpdates(user: User, openCalendar: () => void) {
  if (Platform.OS !== 'android') return;
  let active = true;
  const sync = async (token?: string) => {
    const prev = await preferences(user);
    if (!active || !prev.token) return;
    if (!(await N.getPermissionsAsync()).granted) {
      if (active) await updates(user, false);
      return;
    }
    const fresh = token || (await N.getDevicePushTokenAsync()).data;
    if (active && fresh !== prev.token) await updates(user, true, fresh);
  };
  void sync().catch(() => {});
  const tap = N.addNotificationResponseReceivedListener((response) => {
    if (
      active &&
      response.notification.request.content.data?.screen === 'calendar'
    )
      openCalendar();
  });
  const listener = N.addPushTokenListener((t) => {
    void sync(t.data).catch(() => {});
  });
  return () => {
    active = false;
    tap.remove();
    listener.remove();
  };
}
export async function stopPreferences(user: User, deleted = false) {
  if (Platform.OS !== 'android') return;
  const prev = await preferences(user);
  await cancelPrayer();
  if (prev.token) {
    if (!deleted)
      await updates(user, false).catch(() =>
        N.unregisterForNotificationsAsync(),
      );
    else await N.unregisterForNotificationsAsync().catch(() => {});
  }
  await AsyncStorage.removeItem(key(user));
}
