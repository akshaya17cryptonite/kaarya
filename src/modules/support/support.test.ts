import { describe, it, expect } from "vitest";
import {
  createSupportTicket,
  getSupportTicketsForBooking,
  getSupportCategoryLabel,
} from "./service";
import { TicketStatus } from "@prisma/client";

describe("Booking Support & Issue Reporting Domain Unit Tests", () => {
  const testUserId = "u_rohit_support";
  const testBookingId = "bk_support_001";

  it("maps issue category IDs to human-readable labels", () => {
    expect(getSupportCategoryLabel("SERVICE_QUALITY")).toBe(
      "Service Quality / 30-Day Rework"
    );
    expect(getSupportCategoryLabel("UNKNOWN")).toBe("UNKNOWN");
  });

  it("validates short or missing descriptions safely", async () => {
    const res = await createSupportTicket({
      bookingId: testBookingId,
      userId: testUserId,
      category: "SERVICE_QUALITY",
      subject: "Leak still dripping",
      description: "short",
    });

    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
  });

  it("creates and retrieves a support ticket for a booking", async () => {
    const createRes = await createSupportTicket({
      bookingId: testBookingId,
      bookingNumber: "BK-202610-9182",
      userId: testUserId,
      category: "SERVICE_QUALITY",
      subject: "Kitchen sink tap dripping after service",
      description: "The washer replaced yesterday started dripping again this morning.",
      phone: "+919811122233",
      email: "rohit@example.com",
    });

    expect(createRes.success).toBe(true);
    expect(createRes.ticket).toBeDefined();
    expect(createRes.ticket?.status).toBe(TicketStatus.OPEN);
    expect(createRes.ticket?.bookingId).toBe(testBookingId);

    const list = await getSupportTicketsForBooking(testBookingId, testUserId);
    expect(list.length).toBeGreaterThan(0);
    expect(list[0].subject).toBe("Kitchen sink tap dripping after service");
  });
});
