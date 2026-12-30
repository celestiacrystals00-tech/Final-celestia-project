const SAVED_ORDERS_KEY = 'celestia-saved-orders-v1';

export interface SavedOrderEntry {
  reference: string;
  token: string;
  createdAt: string;
}

export function getSavedOrders(): SavedOrderEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedOrderEntry =>
        item && typeof item.reference === 'string' && typeof item.token === 'string'
    );
  } catch {
    return [];
  }
}

export function saveOrderEntry(entry: SavedOrderEntry): void {
  if (typeof window === 'undefined') return;
  try {
    const prev = getSavedOrders().filter((e) => e.reference !== entry.reference);
    const next = [entry, ...prev].slice(0, 20);
    window.localStorage.setItem(SAVED_ORDERS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('storage'));
  } catch {
    // ignore storage errors
  }
}
