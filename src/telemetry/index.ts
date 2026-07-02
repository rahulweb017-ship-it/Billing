import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const INSTALL_ID_KEY = 'telemetry_install_id';
const LAST_OPEN_KEY = 'telemetry_last_open_day';

const SUPABASE_URL = Constants.expoConfig?.extra?.supabaseUrl as string | undefined ?? '';
const SUPABASE_ANON_KEY = Constants.expoConfig?.extra?.supabaseAnonKey as string | undefined ?? '';
const TELEMETRY_ENABLED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

type EventType = 'app_open' | 'invoice_created' | 'pro_upgraded';

let cachedInstallId: string | null = null;

const randomHex = (size: number) =>
  Array.from({ length: size }, () => Math.floor(Math.random() * 16).toString(16)).join('');

const createInstallId = () =>
  `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${((8 + Math.floor(Math.random() * 4))).toString(16)}${randomHex(3)}-${randomHex(12)}`;

async function getInstallId(): Promise<string> {
  if (cachedInstallId) return cachedInstallId;
  const stored = await AsyncStorage.getItem(INSTALL_ID_KEY);
  if (stored) {
    cachedInstallId = stored;
    return stored;
  }
  const id = createInstallId();
  await AsyncStorage.setItem(INSTALL_ID_KEY, id);
  cachedInstallId = id;
  return id;
}

async function upsertInstall(installId: string) {
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const response = await fetch(`${SUPABASE_URL}/rest/v1/installs?on_conflict=install_id`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify([
      {
        install_id: installId,
        platform: Platform.OS,
        app_version: appVersion,
        last_seen: new Date().toISOString(),
      },
    ]),
  });
  if (!response.ok) throw new Error('Failed to upsert install');
}

async function insertEvent(installId: string, eventType: EventType, payload: Record<string, unknown> = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/events`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify([
      {
        install_id: installId,
        event_type: eventType,
        payload,
      },
    ]),
  });
  if (!response.ok) throw new Error('Failed to insert event');
}

function silent(promise: Promise<void>) {
  promise.catch(() => {});
}

export function trackAppOpen() {
  if (!TELEMETRY_ENABLED) return;
  silent((async () => {
    const installId = await getInstallId();
    const today = new Date().toISOString().slice(0, 10);
    const lastOpen = await AsyncStorage.getItem(LAST_OPEN_KEY);

    await upsertInstall(installId);

    if (lastOpen !== today) {
      await AsyncStorage.setItem(LAST_OPEN_KEY, today);
      await insertEvent(installId, 'app_open');
    }
  })());
}

export function trackInvoiceCreated(grandTotal: number) {
  if (!TELEMETRY_ENABLED) return;
  silent((async () => {
    const installId = await getInstallId();
    await insertEvent(installId, 'invoice_created', { grandTotal });
  })());
}

export function trackProUpgraded() {
  if (!TELEMETRY_ENABLED) return;
  silent((async () => {
    const installId = await getInstallId();
    await insertEvent(installId, 'pro_upgraded');
  })());
}
