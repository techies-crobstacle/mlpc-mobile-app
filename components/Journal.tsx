import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import {
  View,
  Modal,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { randomUUID } from 'expo-crypto';
import { getBook, saveItem, type RecordItem } from '../utils/local';
import type { Person } from '../utils/api';
import { localDay } from '../utils/calendar';
import { safeSnapshot, toggleSaved, visibleEntries } from '../utils/notebook';
import { Text, Field, Action, s, teal } from './ui';

type BookState = {
  list: RecordItem[];
  ready: boolean;
  busy: boolean;
  edit: (entry: RecordItem) => void;
  save: (entry: RecordItem) => Promise<boolean>;
};
const Book = createContext<BookState>(null!);
function dateLabel(day: string) {
  return new Date(day + 'T12:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
export function Notebook({
  uid,
  children,
}: {
  uid: string;
  children: ReactNode;
}) {
  const [list, set] = useState<RecordItem[]>([]),
    [ready, loaded] = useState(false),
    [busy, wait] = useState(false);
  const [entry, edit] = useState<RecordItem | null>(null),
    [text, type] = useState('');
  const lock = useRef(false);
  useEffect(() => {
    if (!uid) return;
    let active = true;
    getBook(uid)
      .then((v) => {
        if (active) {
          set(v);
          loaded(true);
        }
      })
      .catch(() =>
        Alert.alert(
          'Journal unavailable',
          'Please restart MLPC before editing your notes.',
        ),
      );
    return () => {
      active = false;
    };
  }, [uid]);
  async function save(input: RecordItem) {
    if (lock.current || !ready) return false;
    wait(true);
    lock.current = true;
    const next = { ...input, text: input.text.trim(), updated: Date.now() };
    try {
      await saveItem(uid, next);
      set((old) => [
        ...(next.text || next.saved ? [next] : []),
        ...old.filter((e) => e.key !== next.key),
      ]);
      return true;
    } catch {
      Alert.alert(
        'Could not save',
        'Check the space on your phone and try again.',
      );
      return false;
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  const close = () => {
    if (busy) return;
    if (text !== (entry?.text || ''))
      Alert.alert('Discard your changes?', undefined, [
        { text: 'Keep writing' },
        { text: 'Discard', style: 'destructive', onPress: () => edit(null) },
      ]);
    else edit(null);
  };
  return (
    <Book.Provider
      value={{
        list,
        ready,
        busy,
        save,
        edit: (item) => {
          type(item.text);
          edit(item);
        },
      }}
    >
      {children}
      {entry && (
        <Modal visible animationType="slide" transparent onRequestClose={close}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{
              flex: 1,
              justifyContent: 'flex-end',
              backgroundColor: '#0b2f3280',
            }}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{
                maxHeight: '92%',
                flexGrow: 0,
                backgroundColor: 'white',
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
              }}
              contentContainerStyle={{
                padding: 22,
                gap: 14,
                paddingBottom: 42,
              }}
            >
              <Text style={s.label}>
                PRIVATE JOURNAL · {dateLabel(entry.day)}
              </Text>
              <Text accessibilityRole="header" style={s.title}>
                {entry.name}
              </Text>
              <Field
                label="My reflection"
                placeholder="What’s on your heart today?"
                multiline
                textAlignVertical="top"
                style={[s.field, { minHeight: 148, paddingVertical: 12 }]}
                value={text}
                maxLength={500}
                onChangeText={type}
                autoCapitalize="sentences"
                importantForAutofill="no"
              />
              <Text style={s.body}>
                {text.length} / 500 · Only on this device. Prayer sharing leaves
                out your notes.
              </Text>
              <Action
                label="Save reflection"
                disabled={busy || !text.trim()}
                onPress={async () => {
                  if (await save({ ...entry, text })) edit(null);
                }}
              />
              <Action quiet label="Cancel" disabled={busy} onPress={close} />
              {entry.text && (
                <Action
                  danger
                  label="Delete reflection"
                  disabled={busy}
                  onPress={() =>
                    Alert.alert(
                      'Delete this reflection?',
                      entry.saved
                        ? 'The person will stay in Favourites.'
                        : 'This cannot be undone.',
                      [
                        { text: 'Cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: async () => {
                            if (await save({ ...entry, text: '' })) edit(null);
                          },
                        },
                      ],
                    )
                  }
                />
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </Book.Provider>
  );
}
function Favourite({ entry }: { entry: RecordItem }) {
  const { ready, busy, save } = useContext(Book);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: entry.saved, disabled: busy || !ready }}
      disabled={busy || !ready}
      accessibilityLabel={
        entry.saved ? 'Remove from favourites' : 'Add to favourites'
      }
      onPress={() => void save(toggleSaved([entry], entry.key)[0])}
      style={[s.row, { minHeight: 48, alignSelf: 'flex-start', flexShrink: 1 }]}
    >
      <Feather
        name={entry.saved ? 'check-circle' : 'bookmark'}
        size={20}
        color={teal}
      />
      <Text style={[s.link, { flexShrink: 1 }]}>
        {entry.saved ? 'In favourites' : 'Add to favourites'}
      </Text>
    </Pressable>
  );
}
export function PrayerTools({
  person,
  section,
  day,
}: {
  person: Person;
  section: number;
  day: string;
}) {
  const { list, edit, ready, busy } = useContext(Book);
  const key = JSON.stringify([day, section, person.id]);
  const entry = list.find((e) => e.key === key) || {
    key,
    name: person.name,
    day,
    section,
    text: '',
    saved: false,
    updated: 0,
    person: safeSnapshot(person),
  };
  return (
    <View style={{ gap: 10 }}>
      <Favourite entry={entry} />
      <Action
        quiet
        disabled={!ready || busy}
        onPress={() => edit(entry)}
        label={entry.text ? 'Edit private reflection' : 'Write a reflection'}
      />
    </View>
  );
}
export function Journal({
  open,
  today,
}: {
  open: (e: RecordItem) => void;
  today: () => void;
}) {
  const { list, ready, edit, busy } = useContext(Book);
  const [filter, show] = useState('all'),
    [query, search] = useState('');
  const visible: RecordItem[] = visibleEntries(list, filter, query);
  return (
    <>
      <View style={{ gap: 13 }}>
        <Action
          label="New reflection"
          disabled={busy || !ready}
          onPress={() =>
            edit({
              key: randomUUID(),
              name: 'Personal prayer',
              section: -1,
              saved: false,
              day: localDay(new Date()),
              text: '',
              updated: 0,
            })
          }
        />
        <Text style={s.body}>
          Your journal stays on this phone. Sign back in with the same account
          to open it. Uninstalling MLPC removes it.
        </Text>
        {list.length > 0 && (
          <Field
            label="Search journal"
            value={query}
            onChangeText={search}
            placeholder="Name or reflection"
          />
        )}
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          {[
            ['all', 'All'],
            ['saved', 'Favourites'],
            ['notes', 'Reflections'],
          ].map(([id, label]) => (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === id }}
              onPress={() => show(id)}
              style={{
                backgroundColor: filter === id ? teal : '#e1ede6',
                justifyContent: 'center',
                minHeight: 46,
                borderRadius: 20,
                paddingHorizontal: 13,
              }}
            >
              <Text
                style={[
                  s.link,
                  { fontSize: 14, color: filter === id ? 'white' : teal },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {!ready ? (
        <Text style={s.body}>Opening your journal…</Text>
      ) : !visible.length ? (
        <View style={s.panel}>
          <Feather name="book-open" color={teal} size={28} />
          <Text style={s.lead}>
            {query
              ? 'No matches'
              : filter === 'saved'
                ? 'No favourites yet'
                : filter === 'notes'
                  ? 'No reflections yet'
                  : 'A place for your prayers'}
          </Text>
          <Text style={s.body}>
            {query
              ? 'Try another name or word.'
              : 'Open a person from Today to save them or write down a prayer.'}
          </Text>
          <Action
            quiet
            label={query ? 'Clear search' : 'Go to Today'}
            onPress={query ? () => search('') : today}
          />
        </View>
      ) : (
        visible.map((entry) => (
          <View key={entry.key} style={s.panel}>
            <Text style={s.label}>{dateLabel(entry.day).toUpperCase()}</Text>
            <Text style={s.lead}>{entry.name}</Text>
            {!!entry.text && (
              <Text style={s.body} selectable>
                {entry.text}
              </Text>
            )}
            {entry.person && (
              <>
                <Favourite entry={entry} />
                <Action
                  label="View prayer points"
                  quiet
                  onPress={() => open(entry)}
                />
              </>
            )}
            <Action
              label={entry.text ? 'Edit reflection' : 'Write a reflection'}
              quiet
              onPress={() => edit(entry)}
            />
          </View>
        ))
      )}
    </>
  );
}
