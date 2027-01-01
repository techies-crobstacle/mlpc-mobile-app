import * as N from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from 'firebase/auth';
import { request } from './api';

const key = (user: User) => 'mlpc/alerts/' + user.uid;
const dailyId = 'mlpc-daily';
export type Preferences = {
  daily: boolean;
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
export async function daily(
  user: User,
  enabled: boolean,
  hour: number,
  minute: number,
) {
  const prev = await preferences(user);
  if (enabled) {
    await permission();
    await N.scheduleNotificationAsync({
      identifier: dailyId,
      content: {
        title: 'Your daily prayer',
        body: 'Take a moment with today’s prayer calendar.',
        data: { screen: 'calendar' },
      },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: 'mlpc-daily',
      },
    });
  } else await N.cancelScheduledNotificationAsync(dailyId);
  return save(user, { ...prev, daily: enabled, hour, minute });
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
  if (prev.daily) await N.cancelScheduledNotificationAsync(dailyId);
  if (prev.token) {
    if (!deleted)
      await updates(user, false).catch(() =>
        N.unregisterForNotificationsAsync(),
      );
    else await N.unregisterForNotificationsAsync().catch(() => {});
  }
  await AsyncStorage.removeItem(key(user));
}
