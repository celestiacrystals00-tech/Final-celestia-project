export interface SavedSupportTicketEntry {
  id: string;
  reference: string;
  token: string;
  createdAt: string;
}

const STORAGE_KEY = 'celestia-support-tickets-v1';

export function getSavedSupportTickets(): SavedSupportTicketEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is SavedSupportTicketEntry =>
        Boolean(x) &&
        typeof x.id === 'string' &&
        typeof x.reference === 'string' &&
        typeof x.token === 'string'
    );
  } catch {
    return [];
  }
}

export function saveSupportTicketEntry(entry: SavedSupportTicketEntry): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getSavedSupportTickets().filter((t) => t.id !== entry.id);
    const next = [entry, ...current].slice(0, 30);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('celestia-support-updated'));
  } catch {
    // ignore storage errors
  }
}

export function removeSavedSupportTicket(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const next = getSavedSupportTickets().filter((t) => t.id !== id);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('celestia-support-updated'));
  } catch {
    // ignore storage errors
  }
}
