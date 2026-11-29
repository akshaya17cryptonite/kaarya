import { cookies } from "next/headers";
import { prisma, isMockMode } from "@/lib/prisma";
import { getProviderById } from "@/modules/providers/service";

export interface FavoriteProviderItem {
  providerId: string;
  name: string;
  avatarUrl: string | null;
  experienceYears: number;
  averageRating: number;
  totalReviews: number;
  totalCompletedJobs: number;
  currentAddress: string;
  serviceRadiusKm: number;
  categoryName: string;
  categorySlug: string;
  defaultServiceId: string;
  savedAt: string;
}

const MOCK_FAVORITES_COOKIE = "loc_mock_favorites";
const mockFavoritesMemoryStore = new Map<string, string[]>();

function readMockFavoriteIds(userId: string): string[] {
  try {
    const raw = cookies().get(MOCK_FAVORITES_COOKIE)?.value;
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const list = parsed?.[userId];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return mockFavoritesMemoryStore.get(userId) ?? [];
  }
}

function writeMockFavoriteIds(userId: string, ids: string[]): void {
  try {
    const cookieStore = cookies();
    const raw = cookieStore.get(MOCK_FAVORITES_COOKIE)?.value;
    let parsed: Record<string, string[]> = {};
    if (raw) {
      try {
        parsed = JSON.parse(raw) as Record<string, string[]>;
      } catch {
        parsed = {};
      }
    }
    parsed[userId] = ids;

    cookieStore.set(MOCK_FAVORITES_COOKIE, JSON.stringify(parsed), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  } catch {
    mockFavoritesMemoryStore.set(userId, ids);
  }
}

function toggleInMockStore(userId: string, providerId: string): boolean {
  const current = readMockFavoriteIds(userId);
  const exists = current.includes(providerId);
  const updated = exists
    ? current.filter((id) => id !== providerId)
    : [providerId, ...current];
  writeMockFavoriteIds(userId, updated);
  return !exists;
}

/**
 * Returns saved provider IDs for a given user.
 */
export async function getFavoriteProviderIds(userId?: string | null): Promise<string[]> {
  if (!userId) return [];

  if (isMockMode) {
    return readMockFavoriteIds(userId);
  }

  try {
    const rows = await prisma.favoriteProvider.findMany({
      where: { userId },
      select: { providerId: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => r.providerId);
  } catch (err) {
    console.warn("DB getFavoriteProviderIds failed, using fallback:", (err as Error).message);
    return readMockFavoriteIds(userId);
  }
}

/**
 * Retrieves detailed saved provider cards for a customer's account page.
 */
export async function getUserFavoriteProviders(
  userId?: string | null
): Promise<FavoriteProviderItem[]> {
  if (!userId) return [];

  if (isMockMode) {
    const ids = readMockFavoriteIds(userId);
    const items = await Promise.all(
      ids.map(async (providerId) => {
        const detail = await getProviderById(providerId);
        if (!detail) return null;
        const primaryService = detail.services[0];
        return {
          providerId: detail.id,
          name: detail.name,
          avatarUrl: detail.avatarUrl,
          experienceYears: detail.experienceYears,
          averageRating: detail.averageRating,
          totalReviews: detail.totalReviews,
          totalCompletedJobs: detail.totalCompletedJobs,
          currentAddress: detail.currentAddress,
          serviceRadiusKm: detail.serviceRadiusKm,
          categoryName: primaryService?.categoryName || "Home Services",
          categorySlug: primaryService?.categorySlug || "plumber",
          defaultServiceId: primaryService?.serviceId || "cat_plumbing_s_0",
          savedAt: new Date().toISOString(),
        };
      })
    );
    return items.filter((item): item is FavoriteProviderItem => item !== null);
  }

  try {
    const favorites = await prisma.favoriteProvider.findMany({
      where: { userId },
      include: {
        provider: {
          include: {
            user: { include: { profile: true } },
            services: {
              where: { isAvailable: true },
              take: 1,
              include: {
                service: { include: { category: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return favorites.map((fav) => {
      const primaryService = fav.provider.services[0]?.service;
      return {
        providerId: fav.providerId,
        name: fav.provider.user.profile?.name ?? "Verified Partner",
        avatarUrl: fav.provider.user.profile?.avatarUrl ?? null,
        experienceYears: fav.provider.experienceYears,
        averageRating: fav.provider.averageRating,
        totalReviews: fav.provider.totalReviews,
        totalCompletedJobs: fav.provider.totalCompletedJobs,
        currentAddress: fav.provider.currentAddress,
        serviceRadiusKm: fav.provider.serviceRadiusKm,
        categoryName: primaryService?.category?.name || "Home Services",
        categorySlug: primaryService?.category?.slug || "plumber",
        defaultServiceId: primaryService?.id || "cat_plumbing_s_0",
        savedAt: fav.createdAt.toISOString(),
      };
    });
  } catch (err) {
    console.warn("DB getUserFavoriteProviders failed, using fallback:", (err as Error).message);
    return [];
  }
}

/**
 * Toggles saved/favorite state for a provider for the authenticated user.
 */
export async function toggleFavoriteProvider(
  userId: string,
  providerId: string
): Promise<{ success: boolean; isFavorite: boolean; error?: string }> {
  if (!userId || !providerId) {
    return {
      success: false,
      isFavorite: false,
      error: "User ID and Provider ID are required.",
    };
  }

  if (isMockMode) {
    const isFavorite = toggleInMockStore(userId, providerId);
    return { success: true, isFavorite };
  }

  try {
    const existing = await prisma.favoriteProvider.findUnique({
      where: {
        userId_providerId: { userId, providerId },
      },
    });

    if (existing) {
      await prisma.favoriteProvider.delete({
        where: { id: existing.id },
      });
      return { success: true, isFavorite: false };
    }

    await prisma.favoriteProvider.create({
      data: { userId, providerId },
    });
    return { success: true, isFavorite: true };
  } catch (err) {
    console.warn("DB toggleFavoriteProvider failed, using fallback:", (err as Error).message);
    const isFavorite = toggleInMockStore(userId, providerId);
    return { success: true, isFavorite };
  }
}
