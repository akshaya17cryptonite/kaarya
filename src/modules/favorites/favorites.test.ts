import { describe, it, expect } from "vitest";
import {
  getFavoriteProviderIds,
  getUserFavoriteProviders,
  toggleFavoriteProvider,
} from "./service";

describe("Favorites & Saved Professionals Domain Unit Tests", () => {
  const testUserId = "usr_fav_test_01";

  it("returns empty favorites list when userId is missing", async () => {
    const ids = await getFavoriteProviderIds(null);
    expect(ids).toEqual([]);
  });

  it("toggles a provider into and out of favorites cleanly", async () => {
    const addRes = await toggleFavoriteProvider(testUserId, "p2");
    expect(addRes.success).toBe(true);
    expect(addRes.isFavorite).toBe(true);

    const idsAfterAdd = await getFavoriteProviderIds(testUserId);
    expect(idsAfterAdd).toContain("p2");

    const details = await getUserFavoriteProviders(testUserId);
    expect(details.length).toBeGreaterThan(0);
    expect(details[0].providerId).toBe("p2");
    expect(details[0].name).toBe("Suresh Sharma");

    const removeRes = await toggleFavoriteProvider(testUserId, "p2");
    expect(removeRes.success).toBe(true);
    expect(removeRes.isFavorite).toBe(false);

    const idsAfterRemove = await getFavoriteProviderIds(testUserId);
    expect(idsAfterRemove).not.toContain("p2");
  });

  it("rejects empty providerId safely", async () => {
    const res = await toggleFavoriteProvider(testUserId, "");
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
  });
});
