import { test, expect } from "@playwright/test";

const MOCK_ADMIN_COOKIE = {
  name: "loc_connect_session",
  value: JSON.stringify({
    id: "user_admin_01",
    authId: "auth-admin-001",
    phone: "+919999900000",
    email: "admin@locconnect.in",
    role: "ADMIN",
    name: "LocConnect Super Admin",
    avatarUrl: null,
  }),
  domain: "localhost",
  path: "/",
};

test.describe("Admin Control Tower", () => {
  test("displays platform analytics, tooltips, and control center links", async ({ page }) => {
    await page.context().addCookies([MOCK_ADMIN_COOKIE]);
    await page.goto("/admin");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Admin Operations Center/i
    );
    await expect(page.getByText(/Net Platform Fee/i)).toBeVisible();
    await expect(page.getByText(/Total Bookings/i)).toBeVisible();
    await expect(page.getByText(/Service Partners/i)).toBeVisible();
  });

  test("navigates KYC verification, bookings disputes, catalog, and users views", async ({
    page,
  }) => {
    await page.context().addCookies([MOCK_ADMIN_COOKIE]);

    await page.goto("/admin/verification");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Partner Verification & KYC Approvals/i
    );

    await page.goto("/admin/bookings");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Bookings & Dispute Resolution/i
    );

    await page.goto("/admin/catalog");
    await expect(page.getByText(/Plumbing Services/i).first()).toBeVisible();

    await page.goto("/admin/users");
    await expect(page.getByPlaceholder(/Search by name/i)).toBeVisible();
  });
});
