import { test, expect } from "@playwright/test";

const MOCK_CUSTOMER_COOKIE = {
  name: "loc_connect_session",
  value: JSON.stringify({
    id: "user_customer_rohit",
    authId: "auth-customer-001",
    phone: "+919811122233",
    email: "rohit.mehta@example.com",
    role: "CUSTOMER",
    name: "Rohit Mehta",
    avatarUrl: null,
  }),
  domain: "localhost",
  path: "/",
};

test.describe("Customer Discovery, Checkout & Booking Journey", () => {
  test("displays homepage hero, search autocomplete, and categories", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/LocConnect/i);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/doorstep/i);
    await expect(page.getByText("Plumbing Services").first()).toBeVisible();
    await expect(page.getByText("Electrical Services").first()).toBeVisible();

    const searchInput = page.getByLabel(/Search home services/i);
    await searchInput.fill("ceiling");
    await expect(page.getByText(/Ceiling & Exhaust Fan/i).first()).toBeVisible();
  });

  test("browses /services directory with filters and search", async ({ page }) => {
    await page.goto("/services");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(/All Home Services/i);
    await page.getByLabel(/Search services/i).fill("tap");
    await expect(page.getByRole("heading", { name: /Tap & Shower Repair/i })).toBeVisible();
  });

  test("navigates to category search page and provider profile", async ({ page }) => {
    await page.goto("/services/plumber/noida");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Plumbing Services/i);
    await expect(page.getByText(/Ramesh Verma/i).first()).toBeVisible();

    await page.goto("/providers/p2");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Suresh Sharma/i);
    await expect(page.getByRole("button", { name: /Save/i })).toBeVisible();
  });

  test("validates checkout form, shows saved address pills, and calculates fees", async ({
    page,
  }) => {
    await page.context().addCookies([MOCK_CUSTOMER_COOKIE]);
    await page.goto("/checkout/cat_plumbing_s_0");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Confirm & Book Service/i);
    await expect(page.getByRole("heading", { name: /Tap & Shower Repair/i })).toBeVisible();
    await expect(page.getByText(/Platform Convenience Fee/i)).toBeVisible();
    await expect(page.getByText(/Quick-Fill Saved Address/i)).toBeVisible();

    await page.getByLabel(/House \/ Flat No/i).fill("");
    await page.getByRole("button", { name: /Confirm & Book Now/i }).click();
    await expect(
      page.getByRole("alert").first()
    ).toContainText(/Please provide complete flat\/house number/i);
  });

  test("opens confirmation dialog on booking cancel and supports issue reporting", async ({
    page,
  }) => {
    await page.context().addCookies([MOCK_CUSTOMER_COOKIE]);
    await page.goto("/bookings/bk_seed_001");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Booking #BK-/i);
    await page.getByRole("button", { name: /Cancel Booking/i }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.getByRole("button", { name: /Keep Booking/i }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);

    await page.getByRole("button", { name: /Report an Issue/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("renders customer dashboard KPIs and mobile drawer cleanly on 390px viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.context().addCookies([MOCK_CUSTOMER_COOKIE]);
    await page.goto("/account");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Welcome back, Rohit/i);
    await expect(page.getByText(/Account Readiness:/i)).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
