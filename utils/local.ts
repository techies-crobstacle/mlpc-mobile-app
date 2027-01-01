import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Secure from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as FS from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { safeSnapshot, sameDay } from './notebook';
import type { Person } from './api';
import { localDay } from './calendar';

export type RecordItem = {
  key: string;
  name: string;
  day: string;
  text: string;
  saved: boolean;
  section: number;
  person?: Person;
  updated: number;
};
export type Groups = (Person[] | null)[];
const shelf = (uid: string) => 'mlpc/journal/' + uid;
const current = (uid: string) => 'mlpc/today/' + uid;
const digest = (v: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, v);
const record = (uid: string, key: string) => digest(JSON.stringify([uid, key]));
const web = Platform.OS === 'web';
// Web is only used for isolated UI tests. Never store private reflections in browser storage.
const memory = new Map<string, string>();
async function ids(uid: string): Promise<string[]> {
  return JSON.parse((await AsyncStorage.getItem(shelf(uid))) || '[]');
}
async function removeItem(id: string) {
  if (web) memory.delete(id);
  else await Secure.deleteItemAsync(id);
}
export async function getBook(uid: string): Promise<RecordItem[]> {
  const list = await ids(uid);
  const result: RecordItem[] = [];
  for (const id of list) {
    const raw = web ? memory.get(id) : await Secure.getItemAsync(id);
    if (raw) {
      const entry = JSON.parse(raw);
      if ((await record(uid, entry.key)) === id) result.push(entry);
    }
  }
  return result.sort((a, b) => b.updated - a.updated);
}
export async function saveItem(uid: string, item: RecordItem) {
  const id = await record(uid, item.key);
  const list = await ids(uid);
  const others = list.filter((x) => x !== id);
  if (!item.saved && !item.text.trim()) {
    await removeItem(id);
    await AsyncStorage.setItem(shelf(uid), JSON.stringify(others));
  } else {
    const raw = JSON.stringify(item);
    if (!list.includes(id))
      await AsyncStorage.setItem(shelf(uid), JSON.stringify([id, ...others]));
    if (web) memory.set(id, raw);
    else await Secure.setItemAsync(id, raw);
  }
}
export async function clearBook(uid: string) {
  for (const id of await ids(uid)) await removeItem(id);
  await AsyncStorage.removeItem(shelf(uid));
}
const folder = async (uid: string) =>
  FS.cacheDirectory + 'mlpc-' + (await digest(uid)) + '/';
const pending = new Map<string, Promise<void>>();
function serial(uid: string, task: () => Promise<void>) {
  const job = (pending.get(uid) || Promise.resolve())
    .catch(() => {})
    .then(task);
  pending.set(uid, job);
  const done = () => {
    if (pending.get(uid) === job) pending.delete(uid);
  };
  job.then(done, done);
  return job;
}
export function clearDay(uid: string) {
  return serial(uid, async () => {
    await AsyncStorage.removeItem(current(uid));
    if (!web) await FS.deleteAsync(await folder(uid), { idempotent: true });
  });
}
export async function getDay(uid: string, day: string): Promise<Groups | null> {
  const saved = await AsyncStorage.getItem(current(uid));
  if (!saved) return null;
  const groups = sameDay(JSON.parse(saved), day);
  if (!groups) {
    await clearDay(uid);
    return null;
  }
  return groups;
}
export function cacheDay(uid: string, day: string, groups: Groups) {
  return serial(uid, async () => {
    if (day !== localDay(new Date())) return;
    const path = web ? '' : await folder(uid);
    const snapshot = groups.map(
      (g) =>
        g?.map((p): Person => ({
          ...safeSnapshot(p),
          imageUrl: path && p.imageUrl?.startsWith(path) ? p.imageUrl : null,
        })) ?? null,
    );
    const write = () =>
      AsyncStorage.setItem(
        current(uid),
        JSON.stringify({ day, groups: snapshot }),
      );
    await write();
    if (web) return;
    await FS.makeDirectoryAsync(path, { intermediates: true });
    const keep = new Set<string>();
    await Promise.all(
      groups.map(async (g, i) => {
        for (const [j, p] of (g || []).entries()) {
          const src = p.imageUrl;
          if (!src) continue;
          if (src.startsWith(path)) {
            keep.add(src);
            continue;
          }
          if (
            !src.startsWith(
              'https://storage.googleapis.com/mlpc-d24cd.firebasestorage.app/',
            )
          )
            continue;
          const file =
            path +
            (await digest(
              day + ':' + i + ':' + p.id + ':' + src.split('?')[0],
            )) +
            '.jpg';
          try {
            if (!(await FS.getInfoAsync(file)).exists) {
              const temp = file + '.partial';
              const result = await FS.downloadAsync(src, temp);
              if (result.status !== 200) continue;
              await FS.moveAsync({ from: temp, to: file });
            }
            keep.add(file);
            snapshot[i]![j].imageUrl = file;
          } catch {
            /* Text is still available offline. */
          }
        }
      }),
    );
    await write();
    for (const file of await FS.readDirectoryAsync(path))
      if (!keep.has(path + file))
        await FS.deleteAsync(path + file, { idempotent: true });
  });
}
