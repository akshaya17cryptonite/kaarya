"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/modules/auth/service";
import { createSupportTicket, type SupportTicketItem } from "./service";

const ReportIssueSchema = z.object({
  bookingId: z.string().trim().min(1, "Booking ID is required."),
  bookingNumber: z.string().trim().optional(),
  category: z.enum([
    "SERVICE_QUALITY",
    "LATE_ARRIVAL",
    "PRICING_DISPUTE",
    "PAYMENT_ISSUE",
    "PARTNER_BEHAVIOR",
    "OTHER",
  ]),
  subject: z
    .string()
    .trim()
    .min(4, "Subject must be at least 4 characters.")
    .max(120, "Subject must be under 120 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Please describe the issue in at least 10 characters.")
    .max(1000, "Description must be under 1000 characters."),
});

/**
 * Server Action: Submit an issue report / 30-day rework claim for a booking.
 */
export async function reportBookingIssueAction(formData: FormData): Promise<{
  success: boolean;
  ticket?: SupportTicketItem;
  requiresAuth?: boolean;
  error?: string;
}> {
  const session = await getSession();
  if (!session) {
    return {
      success: false,
      requiresAuth: true,
      error: "Please sign in to report a booking issue.",
    };
  }

  const parsed = ReportIssueSchema.safeParse({
    bookingId: formData.get("bookingId"),
    bookingNumber: formData.get("bookingNumber") || undefined,
    category: formData.get("category") || "SERVICE_QUALITY",
    subject: formData.get("subject"),
    description: formData.get("description"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid issue report details.",
    };
  }

  const result = await createSupportTicket({
    bookingId: parsed.data.bookingId,
    bookingNumber: parsed.data.bookingNumber,
    userId: session.id,
    category: parsed.data.category,
    subject: parsed.data.subject,
    description: parsed.data.description,
    phone: session.phone,
    email: session.email,
  });

  if (result.success) {
    revalidatePath(`/bookings/${parsed.data.bookingId}`);
    revalidatePath("/account");
    revalidatePath("/", "layout");
  }

  return result;
}
