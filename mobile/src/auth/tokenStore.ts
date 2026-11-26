import * as SecureStore from 'expo-secure-store';

const ACCESS_KEY = 'bookit.accessToken';
const REFRESH_KEY = 'bookit.refreshToken';

type Tokens = { accessToken: string | null; refreshToken: string | null };

let cached: Tokens | null = null;

const read = (key: string) => SecureStore.getItemAsync(key).catch(() => null);

async function load(): Promise<Tokens> {
  if (!cached) {
    const [accessToken, refreshToken] = await Promise.all([read(ACCESS_KEY), read(REFRESH_KEY)]);
    cached = { accessToken, refreshToken };
  }
  return cached;
}

export const getAccessToken = async () => (await load()).accessToken;
export const getRefreshToken = async () => (await load()).refreshToken;

type Listener = (tokens: Tokens) => void;
const listeners = new Set<Listener>();

export function onTokensChanged(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function setTokens(accessToken: string, refreshToken: string | null) {
  cached = { accessToken, refreshToken };
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_KEY, accessToken).catch(() => null),
    refreshToken
      ? SecureStore.setItemAsync(REFRESH_KEY, refreshToken).catch(() => null)
      : SecureStore.deleteItemAsync(REFRESH_KEY).catch(() => null),
  ]);
  listeners.forEach((listener) => listener(cached!));
}

export async function clearTokens() {
  cached = { accessToken: null, refreshToken: null };
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_KEY).catch(() => null),
    SecureStore.deleteItemAsync(REFRESH_KEY).catch(() => null),
  ]);
  listeners.forEach((listener) => listener(cached!));
}
