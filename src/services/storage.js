// Thin wrapper over localStorage used ONLY for the Part A demonstration.
// This is not secure storage. Replace the services that use it with Supabase calls later.
const memory = new Map()
const store = typeof localStorage !== 'undefined' ? localStorage : null

export const storage = {
  get(key, fallback) {
    try {
      const raw = store ? store.getItem(key) : memory.get(key)
      return raw ? JSON.parse(raw) : fallback
    } catch { return fallback }
  },
  set(key, value) {
    const raw = JSON.stringify(value)
    if (store) store.setItem(key, raw); else memory.set(key, raw)
  },
  remove(key) { if (store) store.removeItem(key); else memory.delete(key) },
}
