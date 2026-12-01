import { test, expect } from "@playwright/test";

test.describe("Authentication & Access Control Journey", () => {
  test("displays customer registration form cleanly", async ({ page }) => {
    await page.goto("/register");

    await expect(page.getByText(/Join LocConnect/i)).toBeVisible();
    await expect(page.getByLabel(/Full Name/i)).toBeVisible();
    await expect(page.getByLabel(/Mobile Number/i)).toBeVisible();
    await expect(page.getByLabel(/Password/i)).toBeVisible();
  });

  test("switches between password and OTP login modes on /login", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByRole("tab", { name: /Password/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Phone OTP/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Forgot Password/i })).toBeVisible();
  });

  test("navigates cleanly to forgot password page", async ({ page }) => {
    await page.goto("/forgot-password");

    await expect(page.getByText(/Forgot Password/i).first()).toBeVisible();
    await expect(page.getByLabel(/Email or Mobile Number/i)).toBeVisible();
  });

  test("protects private customer and admin routes from unauthenticated visitors", async ({
    page,
  }) => {
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login\?redirectTo=%2Faccount/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?redirectTo=%2Fadmin/);
  });

  test("returns healthy status from /api/health endpoint", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBe(true);
    const data = await res.json();
    expect(data.status).toBe("ok");
  });
});
