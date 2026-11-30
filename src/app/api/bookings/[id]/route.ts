import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getBookingById,
  cancelBooking,
  canUserAccessBooking,
} from "@/modules/bookings/service";
import { getSession } from "@/modules/auth/service";
import { isMockMode } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const BookingPatchSchema = z.object({
  action: z.literal("CANCEL"),
  reason: z.string().trim().max(300).optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const booking = await getBookingById(params.id);
    if (!booking) {
      return NextResponse.json({ success: false, error: "Booking not found" }, { status: 404 });
    }

    if (!isMockMode && !canUserAccessBooking(booking, session)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ success: true, booking }, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to retrieve booking." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = BookingPatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid action." },
        { status: 400 }
      );
    }

    if (!isMockMode) {
      const existing = await getBookingById(params.id);
      if (!existing) {
        return NextResponse.json({ success: false, error: "Booking not found" }, { status: 404 });
      }
      if (!canUserAccessBooking(existing, session)) {
        return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
      }
    }

    const res = await cancelBooking(
      params.id,
      parsed.data.reason || "Cancelled by user via API",
      session.role === "PROVIDER" ? "PROVIDER" : "CUSTOMER"
    );
    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update booking." },
      { status: 500 }
    );
  }
}
