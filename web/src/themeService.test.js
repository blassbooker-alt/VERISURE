import test from "node:test";
import assert from "node:assert/strict";
import {
  applyThemePreference, getAccountThemePreference, normalizeThemePreference, readThemePreference,
  resolveThemePreference, saveThemePreference, saveLocalThemePreference, themeStorageKey,
} from "./themeService.js";

function createStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    values,
  };
}

test("appearance defaults to Azul Fortalfy and preserves supported explicit choices", () => {
  assert.equal(normalizeThemePreference("invalid"), "blue");
  assert.equal(normalizeThemePreference("blue"), "blue");
  assert.equal(normalizeThemePreference("light"), "light");
  assert.equal(normalizeThemePreference("dark"), "dark");
  assert.equal(normalizeThemePreference("system"), "blue");
  assert.equal(readThemePreference(createStorage()), "blue");
  assert.equal(resolveThemePreference("light"), "light");
  assert.equal(resolveThemePreference("dark"), "dark");
  assert.equal(resolveThemePreference("blue"), "blue");
});

test("appearance persistence uses separate guest and per-account storage keys", () => {
  const storage = createStorage();
  storage.setItem("fortalfy.theme.guest.v1", "dark");
  storage.setItem("fortalfy.theme.user.user-a.v1", "dark");
  assert.notEqual(themeStorageKey("user-a"), themeStorageKey("user-b"));
  assert.equal(saveLocalThemePreference("light", storage, "user-a"), true);
  assert.equal(readThemePreference(storage, "user-a"), "light");
  assert.equal(readThemePreference(storage, "user-b"), "blue");
  assert.equal(readThemePreference(storage), "blue");
});

test("account metadata takes precedence over its local fallback", () => {
  const storage = createStorage();
  saveLocalThemePreference("light", storage, "user-a");
  assert.equal(getAccountThemePreference({ id: "user-a", user_metadata: { fortalfy_theme_v2: "dark" } }, storage), "dark");
  assert.equal(getAccountThemePreference({ id: "user-a", user_metadata: { fortalfy_theme_v2: "light" } }, storage), "light");
  assert.equal(getAccountThemePreference({ id: "user-a", user_metadata: { fortalfy_theme: "dark" } }, storage), "light");
});

test("applying a preference updates the root theme without navigation or reload", () => {
  const root = { dataset: {}, style: {} };
  assert.equal(applyThemePreference("blue", root), "blue");
  assert.deepEqual(root.dataset, { theme: "blue" });
  assert.equal(root.style.colorScheme, "light");
  root.dataset = {};
  root.style = {};
  assert.equal(applyThemePreference("light", root), "light");
  assert.deepEqual(root.dataset, { theme: "light" });
  assert.equal(root.style.colorScheme, "light");
});

test("saving appearance writes locally and syncs non-sensitive account metadata", async () => {
  const storage = createStorage();
  const originalStorage = globalThis.localStorage;
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  let sent;
  try {
    const result = await saveThemePreference({ auth: { updateUser: async value => { sent = value; return { error: null }; } } }, "user-a", "light");
    assert.deepEqual(result, { localSaved: true, synced: true });
    assert.deepEqual(sent, { data: { fortalfy_theme_v2: "light" } });
    assert.equal(readThemePreference(storage, "user-a"), "light");
  } finally {
    if (originalStorage === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, "localStorage", { configurable: true, value: originalStorage });
  }
});
