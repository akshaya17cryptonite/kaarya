import { describe, it, expect } from "vitest";
import {
  computeCustomerDashboardStats,
  computeCustomerProfileCompletion,
  computeProviderReadiness,
} from "./dashboard-metrics";

describe("Role Dashboard Metrics & Readiness Helpers", () => {
  it("computes accurate customer booking KPIs ignoring cancelled spend", () => {
    const stats = computeCustomerDashboardStats([
      { status: "ACCEPTED", totalAmount: 500 },
      { status: "COMPLETED", totalAmount: 400 },
      { status: "CANCELLED", totalAmount: 300 },
      { status: "IN_PROGRESS", totalAmount: 250 },
    ]);

    expect(stats.totalBookings).toBe(4);
    expect(stats.activeBookings).toBe(2);
    expect(stats.completedBookings).toBe(1);
    expect(stats.cancelledBookings).toBe(1);
    expect(stats.totalSpent).toBe(1150);
  });

  it("computes customer profile completion percentage dynamically", () => {
    const partial = computeCustomerProfileCompletion({
      name: "Rohit Mehta",
      phone: "+919811122233",
      email: null,
      addressCount: 0,
    });
    expect(partial.completedCount).toBe(2);
    expect(partial.percentage).toBe(50);

    const full = computeCustomerProfileCompletion({
      name: "Rohit Mehta",
      phone: "+919811122233",
      email: "rohit@example.com",
      addressCount: 2,
    });
    expect(full.percentage).toBe(100);
  });

  it("evaluates provider operational readiness across all 5 steps", () => {
    const res = computeProviderReadiness({
      verificationStatus: "VERIFIED",
      kycDocumentsCount: 2,
      activeServicesCount: 3,
      availabilitySlotsCount: 0,
      hasPayoutDetails: true,
      hasBioAndAddress: true,
    });

    expect(res.completedCount).toBe(4);
    expect(res.totalCount).toBe(5);
    expect(res.percentage).toBe(80);
  });
});
