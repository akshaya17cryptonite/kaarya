import { describe, it, expect } from "vitest";
import { generateBookingNumber, canUserAccessBooking } from "./service";
import { verifyRazorpaySignature } from "@/modules/payments/service";
import { calculateMarketplaceSplit } from "@/modules/payments";
import { CheckoutBookingSchema, extractFieldErrors } from "./validation";

describe("Customer Booking Flow Unit Tests", () => {
  describe("generateBookingNumber", () => {
    it("generates booking numbers in correct format BK-YYYYMM-XXXX", () => {
      const b1 = generateBookingNumber();
      const b2 = generateBookingNumber();

      expect(b1).toMatch(/^BK-\d{6}-\d{4}$/);
      expect(b2).toMatch(/^BK-\d{6}-\d{4}$/);
      expect(b1).not.toBe(b2);
    });
  });

  describe("Fee Breakdown for Booking", () => {
    it("calculates accurate total payable and provider split for a service", () => {
      // For a ₹499 service:
      // 15% platform fee = 75
      // 18% GST on 75 = 14
      // Total payable = 499 + 14 = 513
      // Provider earnings = 499 - 75 = 424
      const split = calculateMarketplaceSplit(499);
      expect(split.servicePrice).toBe(499);
      expect(split.platformFee).toBe(75);
      expect(split.taxOnFee).toBe(14);
      expect(split.totalCustomerPayable).toBe(513);
      expect(split.providerEarning).toBe(424);
    });
  });

  describe("Razorpay Signature Verification", () => {
    it("verifies mock orders automatically in development", () => {
      const isValid = verifyRazorpaySignature({
        orderId: "order_mock_12345",
        paymentId: "pay_mock_999",
        signature: "test_sig",
      });
      expect(isValid).toBe(true);
    });
  });

  describe("Checkout Form Schema Validation", () => {
    it("accepts valid checkout payloads including 10-digit phones and 6-digit PINs", () => {
      const parsed = CheckoutBookingSchema.safeParse({
        serviceId: "cat_plumbing_s_0",
        providerId: "p1",
        scheduledDate: "2026-12-01",
        timeSlot: "09:00 AM - 11:00 AM",
        customerName: "Rohit Mehta",
        customerPhone: "+91 9811122233",
        streetAddress: "Flat 402, Stellar Park, Sector 62",
        landmark: "Near Fortis Hospital",
        postalCode: "201309",
        paymentMethod: "ONLINE",
      });
      expect(parsed.success).toBe(true);
    });

    it("rejects invalid phone numbers, short addresses, and malformed PIN codes with field errors", () => {
      const parsed = CheckoutBookingSchema.safeParse({
        serviceId: "cat_plumbing_s_0",
        providerId: "p1",
        scheduledDate: "2026-12-01",
        timeSlot: "09:00 AM - 11:00 AM",
        customerName: "R",
        customerPhone: "12345",
        streetAddress: "Noida",
        postalCode: "123",
        paymentMethod: "ONLINE",
      });

      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const errors = extractFieldErrors(parsed.error);
        expect(errors.customerName).toBeDefined();
        expect(errors.customerPhone).toBeDefined();
        expect(errors.streetAddress).toBeDefined();
        expect(errors.postalCode).toBeDefined();
      }
    });
  });

  describe("Booking Ownership Access Control", () => {
    const sampleBooking = {
      customerId: "cust_01",
      provider: { userId: "prov_user_01" },
    };

    it("permits owning customer, assigned partner, and admin", () => {
      expect(canUserAccessBooking(sampleBooking, { id: "cust_01", role: "CUSTOMER" })).toBe(true);
      expect(canUserAccessBooking(sampleBooking, { id: "prov_user_01", role: "PROVIDER" })).toBe(true);
      expect(canUserAccessBooking(sampleBooking, { id: "admin_01", role: "ADMIN" })).toBe(true);
    });

    it("denies unrelated customers and providers", () => {
      expect(canUserAccessBooking(sampleBooking, { id: "other_cust", role: "CUSTOMER" })).toBe(false);
      expect(canUserAccessBooking(sampleBooking, { id: "other_prov", role: "PROVIDER" })).toBe(false);
    });
  });
});
