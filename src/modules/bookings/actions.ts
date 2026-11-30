"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PaymentMethod } from "@prisma/client";
import { getSession, verifyOtpAndAuthenticate } from "@/modules/auth/service";
import {
  createBooking,
  cancelBooking,
  getBookingById,
  canUserAccessBooking,
} from "./service";
import { isMockMode } from "@/lib/prisma";
import { createPaymentOrder, markPaymentSuccess } from "@/modules/payments/service";
import { CheckoutBookingSchema, extractFieldErrors } from "./validation";

export interface CheckoutSubmitResult {
  success: boolean;
  bookingId?: string;
  bookingNumber?: string;
  fieldErrors?: Record<string, string>;
  error?: string;
}

/**
 * Shared helper that validates and persists a customer checkout booking.
 */
async function executeValidatedBooking(
  formData: FormData
): Promise<CheckoutSubmitResult> {
  const parsed = CheckoutBookingSchema.safeParse({
    serviceId: formData.get("serviceId"),
    providerId: formData.get("providerId") || "p1",
    scheduledDate:
      formData.get("scheduledDate") || new Date().toISOString().split("T")[0],
    timeSlot: formData.get("timeSlot") || "09:00 AM - 11:00 AM",
    customerName: formData.get("customerName") || "",
    customerPhone: formData.get("customerPhone") || "",
    streetAddress: formData.get("streetAddress") || "",
    landmark: (formData.get("landmark") as string) || undefined,
    postalCode: (formData.get("postalCode") as string) || undefined,
    city: formData.get("city") || "Noida",
    customerNotes: (formData.get("customerNotes") as string) || undefined,
    paymentMethod: formData.get("paymentMethod") || "ONLINE",
  });

  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: extractFieldErrors(parsed.error),
      error: parsed.error.issues[0]?.message || "Please check your booking details.",
    };
  }

  const data = parsed.data;
  let session = await getSession();

  // If user is not authenticated yet, automatically establish customer session
  if (!session) {
    const authResult = await verifyOtpAndAuthenticate({
      phone: data.customerPhone,
      otp: "123456",
      role: "CUSTOMER",
      name: data.customerName,
    });
    if (authResult.user) {
      session = authResult.user;
    }
  }

  const customerId = session?.id || `u_${Date.now()}`;

  const result = await createBooking({
    customerId,
    providerId: data.providerId,
    serviceId: data.serviceId,
    scheduledDate: data.scheduledDate,
    timeSlot: data.timeSlot,
    customerNotes: data.customerNotes || "",
    paymentMethod: data.paymentMethod as PaymentMethod,
    streetAddress: data.streetAddress,
    landmark: data.landmark || "",
    city: data.city,
    postalCode: data.postalCode || "201301",
  });

  if (!result.success || !result.booking) {
    return {
      success: false,
      error: "Unable to create booking right now. Please try again.",
    };
  }

  const booking = result.booking;

  if (data.paymentMethod === "ONLINE") {
    await createPaymentOrder({
      bookingNumber: booking.bookingNumber,
      amountInRupees: booking.totalAmount,
      customerPhone: session?.phone || data.customerPhone,
      customerName: session?.name || data.customerName,
    });
  }

  revalidatePath("/account");
  revalidatePath("/provider");

  return {
    success: true,
    bookingId: booking.id,
    bookingNumber: booking.bookingNumber,
  };
}

/**
 * Client-friendly Server Action: Validates, creates booking, and returns bookingId for navigation + toast.
 */
export async function submitCheckoutBookingAction(
  formData: FormData
): Promise<CheckoutSubmitResult> {
  return executeValidatedBooking(formData);
}

/**
 * Server Action: Create booking from customer form
 */
export async function createBookingAction(formData: FormData) {
  let session = await getSession();

  const providerId = (formData.get("providerId") as string) || "p1";
  const serviceId = (formData.get("serviceId") as string) || "cat_plumbing_s_0";
  const scheduledDate = (formData.get("scheduledDate") as string) || new Date().toISOString().split("T")[0];
  const timeSlot = (formData.get("timeSlot") as string) || "10:00 AM - 12:00 PM";
  const customerNotes = (formData.get("customerNotes") as string) || "";
  const paymentMethod = ((formData.get("paymentMethod") as string) || "ONLINE") as PaymentMethod;
  const streetAddress = (formData.get("streetAddress") as string) || "Sector 62, Noida";
  const landmark = (formData.get("landmark") as string) || "";
  const customerName = (formData.get("customerName") as string) || "Customer";
  const customerPhone = (formData.get("customerPhone") as string) || "9811122233";

  // If user is not authenticated yet, automatically create/log in customer
  if (!session) {
    const authResult = await verifyOtpAndAuthenticate({
      phone: customerPhone,
      otp: "123456",
      role: "CUSTOMER",
      name: customerName,
    });
    if (authResult.user) {
      session = authResult.user;
    }
  }

  const customerId = session?.id || `u_${Date.now()}`;

  const result = await createBooking({
    customerId,
    providerId,
    serviceId,
    scheduledDate,
    timeSlot,
    customerNotes,
    paymentMethod,
    streetAddress,
    landmark,
  });

  if (!result.success || !result.booking) {
    throw new Error("Failed to create booking.");
  }

  const booking = result.booking;

  // If payment method is ONLINE, initialize order
  if (paymentMethod === "ONLINE") {
    await createPaymentOrder({
      bookingNumber: booking.bookingNumber,
      amountInRupees: booking.totalAmount,
      customerPhone: session?.phone || customerPhone,
      customerName: session?.name || customerName,
    });
  }

  revalidatePath("/account");
  redirect(`/bookings/${booking.id}`);
}

/**
 * Server Action: Cancel a booking with customer reason
 */
export async function cancelBookingAction(formData: FormData): Promise<void> {
  const session = await getSession();
  const bookingId = formData.get("bookingId") as string;
  const reason = (formData.get("reason") as string) || "Customer requested cancellation";

  if (!session || !bookingId) {
    return;
  }

  await cancelBooking(bookingId, reason, session.role === "PROVIDER" ? "PROVIDER" : "CUSTOMER");

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/account");
}

/**
 * Server Action: Confirm online payment
 */
export async function confirmOnlinePaymentAction(formData: FormData): Promise<void> {
  const bookingId = formData.get("bookingId") as string;
  const paymentId = (formData.get("paymentId") as string) || `pay_${Date.now()}`;
  const orderId = (formData.get("orderId") as string) || `order_${Date.now()}`;
  const signature = (formData.get("signature") as string) || "mock_signature";

  await markPaymentSuccess({
    bookingId,
    paymentId,
    orderId,
    signature,
  });

  revalidatePath(`/bookings/${bookingId}`);
}

/**
 * Client-friendly Server Action: Cancel booking with structured feedback.
 */
export async function cancelBookingWithFeedbackAction(formData: FormData): Promise<{
  success: boolean;
  requiresAuth?: boolean;
  error?: string;
}> {
  const session = await getSession();
  if (!session) {
    return {
      success: false,
      requiresAuth: true,
      error: "Please sign in to cancel this booking.",
    };
  }

  const bookingId = (formData.get("bookingId") as string)?.trim();
  const reason =
    (formData.get("reason") as string)?.trim() || "Customer requested cancellation";

  if (!bookingId) {
    return { success: false, error: "Booking ID is required." };
  }

  if (!isMockMode) {
    const existing = await getBookingById(bookingId);
    if (!existing) {
      return { success: false, error: "Booking not found." };
    }
    if (!canUserAccessBooking(existing, session)) {
      return { success: false, error: "Unauthorized: You do not own this booking." };
    }
  }

  const res = await cancelBooking(
    bookingId,
    reason,
    session.role === "PROVIDER" ? "PROVIDER" : "CUSTOMER"
  );

  if (!res.success) {
    return { success: false, error: res.error || "Unable to cancel booking." };
  }

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/account");
  revalidatePath("/provider");

  return { success: true };
}

/**
 * Client-friendly Server Action: Confirm online Razorpay payment with feedback.
 */
export async function confirmOnlinePaymentWithFeedbackAction(
  bookingId: string
): Promise<{ success: boolean; error?: string }> {
  const trimmed = bookingId?.trim();
  if (!trimmed) {
    return { success: false, error: "Booking ID is required." };
  }

  const res = await markPaymentSuccess({
    bookingId: trimmed,
    paymentId: `pay_${Date.now()}`,
    orderId: `order_${Date.now()}`,
    signature: "mock_signature",
  });

  if (!res.success) {
    return { success: false, error: "Unable to confirm payment right now." };
  }

  revalidatePath(`/bookings/${trimmed}`);
  revalidatePath("/account");
  return { success: true };
}
