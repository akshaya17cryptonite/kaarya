import { test, expect } from "@playwright/test";

const MOCK_PROVIDER_COOKIE = {
  name: "loc_connect_session",
  value: JSON.stringify({
    id: "u_p1",
    authId: "auth-provider-001",
    phone: "+919810111222",
    email: "ramesh.plumber@example.com",
    role: "PROVIDER",
    name: "Ramesh Verma",
    avatarUrl: null,
  }),
  domain: "localhost",
  path: "/",
};

test.describe("Provider Operations Suite", () => {
  test("displays provider dashboard, KPI metrics, and KYC readiness checklist", async ({
    page,
  }) => {
    await page.context().addCookies([MOCK_PROVIDER_COOKIE]);
    await page.goto("/provider");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Ramesh Verma/i);
    await expect(page.getByText(/Partner Profile & KYC Readiness/i)).toBeVisible();
    await expect(page.getByText(/Total Completed Jobs/i)).toBeVisible();
    await expect(page.getByText(/Total Net Earnings/i)).toBeVisible();
  });

  test("views job requests, payout ledger, and weekly schedule", async ({ page }) => {
    await page.context().addCookies([MOCK_PROVIDER_COOKIE]);

    await page.goto("/provider/jobs");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Manage Job Requests & Bookings/i
    );

    await page.goto("/provider/payouts");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Payouts & Earnings Breakdown/i
    );

    await page.goto("/provider/availability");
    await expect(page.getByText(/Monday/i).first()).toBeVisible();
  });
});
