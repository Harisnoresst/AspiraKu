import { test, expect, type Page } from '@playwright/test';

async function login(page: Page, email: string, password: string) {
  await page.goto('/login/admin');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
}

test('halaman utama bisa dibuka', async ({ page }) => {
  const res = await page.goto('/');
  expect(res?.ok()).toBeTruthy();
});

test('admin berhasil login', async ({ page }) => {
  await login(page, 'admin@demo.test', 'password');
  await expect(page).toHaveURL(/\/admin$/);
});

test('password salah ditolak', async ({ page }) => {
  await login(page, 'admin@demo.test', 'salah-banget');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login\/admin/);
});

test('halaman admin tidak bisa dibuka tanpa login', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login/);
});
