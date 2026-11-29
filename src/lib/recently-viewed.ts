export interface RecentlyViewedItem {
  id: string;
  type: "service" | "provider";
  title: string;
  subtitle: string;
  href: string;
  categorySlug?: string;
  price?: number;
  rating?: number;
  viewedAt: number;
}

const STORAGE_KEY = "locconnect_recently_viewed";
export const RECENTLY_VIEWED_EVENT = "locconnect:recently-viewed-updated";
const MAX_RECENT_ITEMS = 8;

export function getRecentlyViewedItems(): RecentlyViewedItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentlyViewedItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        (item.type === "service" || item.type === "provider") &&
        typeof item.title === "string" &&
        typeof item.href === "string"
    );
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(
  item: Omit<RecentlyViewedItem, "viewedAt">
): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentlyViewedItems();
    const filtered = existing.filter(
      (entry) => !(entry.id === item.id && entry.type === item.type)
    );
    const updated: RecentlyViewedItem[] = [
      { ...item, viewedAt: Date.now() },
      ...filtered,
    ].slice(0, MAX_RECENT_ITEMS);

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearRecentlyViewed(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT));
  } catch {
    // Ignore storage errors
  }
}
