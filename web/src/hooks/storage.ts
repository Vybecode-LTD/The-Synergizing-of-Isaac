/**
 * Browser storage that never throws: private windows and blocked storage just mean "nothing saved".
 * `session` keeps the value for this tab only (sessionStorage) instead of across visits (localStorage).
 */
function area(session: boolean): Storage {
  return session ? sessionStorage : localStorage;
}

export function readStored<T>(key: string, fallback: T, session = false): T {
  try {
    const raw = area(session).getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: unknown, session = false): void {
  try {
    area(session).setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do: the page works without it.
  }
}
