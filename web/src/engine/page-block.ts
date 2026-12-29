export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * A JSON block the server put in the page's head for its first paint (`_data_block` in api/app/server_copy.py),
 * where every key in `keys` holds an object. Null without one, for anything that is not that shape, and once
 * the visitor has moved to another page inside the app: the block says which page it was sent for (`data-path`).
 */
export function readPageBlock<T>(
  id: string,
  keys: readonly string[],
  doc: Document | undefined = globalThis.document,
  path: string = globalThis.location?.pathname ?? "",
): T | null {
  const element = doc?.getElementById(id);
  const text = element?.textContent;
  if (!element || !text) return null;
  const sentFor = element.getAttribute("data-path");
  if (sentFor !== null && sentFor !== (path.replace(/\/+$/, "") || "/")) return null;
  try {
    const found: unknown = JSON.parse(text);
    return isRecord(found) && keys.every((key) => isRecord(found[key])) ? (found as T) : null;
  } catch {
    return null;
  }
}
