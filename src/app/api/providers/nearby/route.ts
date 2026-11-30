import { NextResponse } from "next/server";
import { z } from "zod";
import { getFilteredProviders } from "@/modules/providers/service";

export const dynamic = "force-dynamic";

const NearbyQuerySchema = z.object({
  category: z.string().trim().max(50).optional(),
  radius: z.coerce.number().min(1).max(100).optional().default(25),
  rating: z.coerce.number().min(0).max(5).optional().default(0),
  sort: z.enum(["distance", "rating", "experience"]).optional().default("distance"),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = NearbyQuerySchema.safeParse({
      category: searchParams.get("category") || undefined,
      radius: searchParams.get("radius") ?? undefined,
      rating: searchParams.get("rating") ?? undefined,
      sort: searchParams.get("sort") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid query parameters." },
        { status: 400 }
      );
    }

    const providers = await getFilteredProviders({
      categorySlug: parsed.data.category,
      radiusKm: parsed.data.radius,
      minRating: parsed.data.rating,
      sortBy: parsed.data.sort,
    });

    return NextResponse.json(
      {
        success: true,
        count: providers.length,
        providers,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to retrieve nearby providers." },
      { status: 500 }
    );
  }
}
