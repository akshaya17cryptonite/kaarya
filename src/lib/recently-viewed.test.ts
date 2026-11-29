import { describe, it, expect, beforeEach } from "vitest";
import {
  clearRecentlyViewed,
  getRecentlyViewedItems,
  recordRecentlyViewed,
} from "./recently-viewed";

describe("Recently Viewed History Helpers", () => {
  beforeEach(() => {
    clearRecentlyViewed();
  });

  it("records, deduplicates, and orders recently viewed items", () => {
    recordRecentlyViewed({
      id: "cat_plumbing_s_0",
      type: "service",
      title: "Tap & Shower Repair",
      subtitle: "Plumbing Services",
      href: "/checkout/cat_plumbing_s_0",
      categorySlug: "plumber",
      price: 199,
    });

    recordRecentlyViewed({
      id: "p2",
      type: "provider",
      title: "Suresh Sharma",
      subtitle: "Sector 18, Noida",
      href: "/providers/p2",
      categorySlug: "electrician",
      rating: 4.9,
    });

    // Re-recording an existing item should move it to the front without duplicating
    recordRecentlyViewed({
      id: "cat_plumbing_s_0",
      type: "service",
      title: "Tap & Shower Repair",
      subtitle: "Plumbing Services",
      href: "/checkout/cat_plumbing_s_0",
      categorySlug: "plumber",
      price: 199,
    });

    const items = getRecentlyViewedItems();
    expect(items).toHaveLength(2);
    expect(items[0].id).toBe("cat_plumbing_s_0");
    expect(items[1].id).toBe("p2");
  });

  it("caps stored history at 8 items and clears cleanly", () => {
    for (let i = 0; i < 12; i++) {
      recordRecentlyViewed({
        id: `srv_${i}`,
        type: "service",
        title: `Service ${i}`,
        subtitle: "Plumbing",
        href: `/checkout/srv_${i}`,
      });
    }

    const items = getRecentlyViewedItems();
    expect(items).toHaveLength(8);
    expect(items[0].id).toBe("srv_11");

    clearRecentlyViewed();
    expect(getRecentlyViewedItems()).toEqual([]);
  });
});
