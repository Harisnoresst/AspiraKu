import { test, expect, type Page } from '@playwright/test';

// buka halaman, pastikan tidak dialihkan, tidak crash, dan API tidak error
async function cekHalaman(page: Page, path: string) {
  const masalah: string[] = [];
  page.on('pageerror', (e) => masalah.push(e.message));
  page.on('response', (r) => {
    if (r.url().includes('/api/') && r.status() >= 400) masalah.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(path, { waitUntil: 'networkidle' });
  expect(new URL(page.url()).pathname).toBe(path);
  await expect(page.locator('#root')).not.toBeEmpty();
  expect(masalah).toEqual([]);
  page.removeAllListeners('pageerror');
  page.removeAllListeners('response');
}

test.describe('halaman publik', () => {
  for (const path of ['/', '/login', '/login/petugas', '/login/admin', '/register']) {
    test(path, async ({ page }) => cekHalaman(page, path));
  }
});

const peran = [
  { nama: 'pelapor', login: '/login', email: 'pelapor1@demo.test',
    halaman: ['/pelapor', '/pelapor/pengaduan', '/pelapor/pengaduan/buat', '/pelapor/profil'] },
  { nama: 'petugas', login: '/login/petugas', email: 'petugas1@demo.test',
    halaman: ['/petugas', '/petugas/pengaduan', '/petugas/profil'] },
  { nama: 'admin', login: '/login/admin', email: 'admin@demo.test',
    halaman: ['/admin', '/admin/pengaduan', '/admin/kategori', '/admin/petugas',
      '/admin/penugasan', '/admin/statistik', '/admin/aktivitas', '/admin/profil'] },
];

for (const p of peran) {
  test(`semua halaman ${p.nama}`, async ({ page }) => {
    await page.goto(p.login);
    await page.locator('#email').fill(p.email);
    await page.locator('#password').fill('password');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await page.waitForURL((u) => u.pathname === `/${p.nama}`);
    for (const path of p.halaman) {
      await test.step(path, () => cekHalaman(page, path));
    }
  });
}
