import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/modules/auth/service";
import { createBooking, getBookingById } from "@/modules/bookings/service";
import { prisma, isMockMode } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CreateBookingApiSchema = z.object({
  serviceId: z.string().trim().min(1, "Service ID is required."),
  providerId: z.string().trim().min(1).optional().default("p1"),
  scheduledDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "scheduledDate must be YYYY-MM-DD."),
  timeSlot: z.string().trim().min(3, "timeSlot is required.").max(60),
  streetAddress: z.string().trim().min(5, "streetAddress is required.").max(240),
  landmark: z.string().trim().max(120).optional(),
  postalCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "PIN code must be 6 digits.")
    .optional(),
  paymentMethod: z.enum(["ONLINE", "CASH"]).optional().default("ONLINE"),
  customerNotes: z.string().trim().max(400).optional(),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (isMockMode) {
      const sample = await getBookingById("bk_seed_001");
      const mockBookings = sample ? [sample] : [];
      return NextResponse.json(
        { success: true, count: mockBookings.length, bookings: mockBookings },
        { status: 200 }
      );
    }

    const bookings = await prisma.booking.findMany({
      where:
        session.role === "ADMIN"
          ? undefined
          : session.role === "PROVIDER"
          ? { provider: { userId: session.id } }
          : { customerId: session.id },
      include: {
        service: true,
        provider: { include: { user: { include: { profile: true } } } },
        payment: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      { success: true, count: bookings.length, bookings },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to fetch bookings." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = CreateBookingApiSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error:
            parsed.error.issues[0]?.message ||
            "Missing or invalid booking fields (serviceId, scheduledDate, timeSlot, streetAddress).",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const booking = await createBooking({
      customerId: session.id,
      providerId: data.providerId,
      serviceId: data.serviceId,
      scheduledDate: data.scheduledDate,
      timeSlot: data.timeSlot,
      streetAddress: data.streetAddress,
      landmark: data.landmark,
      postalCode: data.postalCode,
      paymentMethod: data.paymentMethod,
      customerNotes: data.customerNotes,
    });

    return NextResponse.json({ success: true, booking }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to create booking." },
      { status: 500 }
    );
  }
}
