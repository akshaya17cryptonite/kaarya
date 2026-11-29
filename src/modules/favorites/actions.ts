"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/modules/auth/service";
import { toggleFavoriteProvider } from "./service";

/**
 * Server Action: Save or remove a service professional from user favorites.
 */
export async function toggleFavoriteAction(providerId: string): Promise<{
  success: boolean;
  isFavorite: boolean;
  requiresAuth?: boolean;
  error?: string;
}> {
  const session = await getSession();
  if (!session) {
    return {
      success: false,
      isFavorite: false,
      requiresAuth: true,
      error: "Please sign in to save verified professionals.",
    };
  }

  const trimmedId = providerId?.trim();
  if (!trimmedId) {
    return {
      success: false,
      isFavorite: false,
      error: "Invalid provider ID.",
    };
  }

  const result = await toggleFavoriteProvider(session.id, trimmedId);

  if (result.success) {
    revalidatePath("/account");
    revalidatePath(`/providers/${trimmedId}`);
    revalidatePath("/services/[category]/[city]", "page");
  }

  return result;
}
