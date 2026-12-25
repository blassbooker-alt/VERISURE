export const THEME_PREFERENCE_KEY = "fortalfy.theme.guest.v2";
export const THEME_METADATA_KEY = "fortalfy_theme_v2";
export const THEME_PREFERENCES = ["blue", "dark"];
const DEFAULT_THEME_PREFERENCE = "blue";

function browserStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function normalizeThemePreference(value) {
  // The former light theme used the retired emerald palette. Keep the user's
  // light preference, but move it to the current Fortalfy blue identity.
  if (value === "dark") return "dark";
  return DEFAULT_THEME_PREFERENCE;
}

export function resolveThemePreference(preference) {
  return normalizeThemePreference(preference);
}

export function themeStorageKey(userId) {
  return userId ? `fortalfy.theme.user.${userId}.v2` : THEME_PREFERENCE_KEY;
}

export function readThemePreference(storage = browserStorage(), userId = null) {
  try {
    return normalizeThemePreference(storage?.getItem(themeStorageKey(userId)));
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

export function saveLocalThemePreference(preference, storage = browserStorage(), userId = null) {
  try {
    storage?.setItem(themeStorageKey(userId), normalizeThemePreference(preference));
    return true;
  } catch {
    return false;
  }
}

export function applyThemePreference(preference, documentElement = globalThis.document?.documentElement) {
  const theme = resolveThemePreference(preference);
  if (documentElement) {
    documentElement.dataset.theme = theme;
  documentElement.style.colorScheme = theme === "dark" ? "dark" : "light";
  }
  return theme;
}

export function initializeThemePreference() {
  const preference = readThemePreference();
  applyThemePreference(preference);
  return preference;
}

export async function saveThemePreference(client, userId, preference) {
  const normalized = normalizeThemePreference(preference);
  const localSaved = saveLocalThemePreference(normalized, browserStorage(), userId);
  if (!userId || !client?.auth?.updateUser) return { localSaved, synced: false };
  const { error } = await client.auth.updateUser({ data: { [THEME_METADATA_KEY]: normalized } });
  if (error) throw Object.assign(error, { localSaved });
  return { localSaved, synced: true };
}

export function getAccountThemePreference(user, storage = browserStorage()) {
  const metadataPreference = user?.user_metadata?.[THEME_METADATA_KEY];
  return THEME_PREFERENCES.includes(metadataPreference)
    ? metadataPreference
    : readThemePreference(storage, user?.id || null);
}
