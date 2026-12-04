// Progress saving. Works without storage (private mode): it just won't remember.
const KEY = 'silly-goose-save-v1';

export function defaultSave() {
  return { stage: 0, difficulty: 'normal', rewards: [], finished: false, muted: false };
}

export function loadSave(storage = safeStorage()) {
  try {
    const raw = storage && storage.getItem(KEY);
    if (!raw) return defaultSave();
    return { ...defaultSave(), ...JSON.parse(raw) };
  } catch { return defaultSave(); }
}

export function writeSave(data, storage = safeStorage()) {
  try { storage && storage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}

function safeStorage() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}
