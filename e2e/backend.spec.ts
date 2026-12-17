import { test, expect, type APIRequestContext } from '@playwright/test';

// Black box ke API. PERHATIAN: tes ini menambah data berlabel [TEST] di web.
const unik = Date.now();

async function masuk(request: APIRequestContext, email: string, password = 'password') {
  const res = await request.post('/api/login', { data: { email, password } });
  expect(res.status()).toBe(200);
  const { token, user } = await res.json();
  return { user, headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } };
}

test('register, login, profil, logout', async ({ request }) => {
  const email = `test${unik}@demo.test`;
  const daftar = await request.post('/api/register', { data: { name: '[TEST] Warga', email, password: 'password123' } });
  expect(daftar.status()).toBe(201);
  const { headers } = await masuk(request, email, 'password123');
  expect((await request.get('/api/me', { headers })).status()).toBe(200);
  expect((await request.get('/api/profile', { headers })).status()).toBe(200);
  expect((await request.put('/api/profile', { headers, data: { name: '[TEST] Warga Baru' } })).status()).toBe(200);
  expect((await request.get('/api/admin/dashboard', { headers })).status()).toBe(403);
  expect((await request.post('/api/logout', { headers })).status()).toBe(200);
  expect((await request.get('/api/me', { headers })).status()).toBe(401);
});

test('alur pengaduan: buat, tugaskan, proses, selesai', async ({ request, page }) => {
  const warga = await masuk(request, 'pelapor1@demo.test');
  const petugas = await masuk(request, 'petugas1@demo.test');
  const admin = await masuk(request, 'admin@demo.test');

  const kategori = (await (await request.get('/api/public/categories')).json()).data;
  const buat = await request.post('/api/pelapor/complaints', {
    headers: warga.headers,
    data: { title: `[TEST] Jalan rusak ${unik}`, category_id: kategori[0].id, description: 'Uji', location: 'Uji' },
  });
  expect(buat.status()).toBe(201);
  const { id } = (await buat.json()).complaint;

  const tugas = await request.post('/api/admin/assignments', {
    headers: admin.headers, data: { complaint_id: id, officer_id: petugas.user.id },
  });
  expect(tugas.status()).toBe(201);

  const url = `/api/petugas/complaints/${id}`;
  const h = petugas.headers;
  expect((await request.post(`${url}/verify`, { headers: h })).status()).toBe(200);
  // lompat status harus ditolak
  expect((await request.patch(`${url}/status`, { headers: h, data: { status: 'selesai', notes: 'x' } })).status()).toBe(422);
  expect((await request.patch(`${url}/status`, { headers: h, data: { status: 'diproses' } })).status()).toBe(200);
  expect((await request.post(`${url}/follow-ups`, { headers: h, data: { description: 'Dikerjakan' } })).status()).toBe(201);
  expect((await request.patch(`${url}/status`, { headers: h, data: { status: 'selesai', notes: 'Beres' } })).status()).toBe(200);

  for (const [prefix, akun] of [['pelapor', warga], ['petugas', petugas]] as const) {
    for (const sub of ['', '/histories', '/follow-ups']) {
      const res = await request.get(`/api/${prefix}/complaints/${id}${sub}`, { headers: akun.headers });
      expect(res.status()).toBe(200);
    }
  }
  expect((await request.get(`/api/admin/complaints/${id}`, { headers: admin.headers })).status()).toBe(200);

  // halaman detail di tampilan web
  await page.goto('/login');
  await page.locator('#email').fill('pelapor1@demo.test');
  await page.locator('#password').fill('password');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await page.waitForURL('**/pelapor');
  await page.goto(`/pelapor/pengaduan/${id}`);
  await expect(page.getByText(`[TEST] Jalan rusak ${unik}`).first()).toBeVisible();
});

test('admin kelola kategori dan petugas', async ({ request }) => {
  const { headers } = await masuk(request, 'admin@demo.test');

  const buat = await request.post('/api/admin/categories', { headers, data: { name: `[TEST] ${unik}` } });
  expect(buat.status()).toBe(201);
  const kat = `/api/admin/categories/${(await buat.json()).category.id}`;
  expect((await request.put(kat, { headers, data: { name: `[TEST] ubah ${unik}` } })).status()).toBe(200);
  expect((await request.patch(`${kat}/toggle-active`, { headers })).status()).toBe(200);
  expect((await request.delete(kat, { headers })).status()).toBe(200);

  const email = `petugas${unik}@demo.test`;
  const baru = await request.post('/api/admin/officers', {
    headers, data: { name: '[TEST] Petugas', email, password: 'password123' },
  });
  expect(baru.status()).toBe(201);
  const off = `/api/admin/officers/${(await baru.json()).officer.id}`;
  expect((await request.put(off, { headers, data: { name: '[TEST] Petugas Ubah' } })).status()).toBe(200);
  expect((await request.patch(`${off}/toggle-active`, { headers })).status()).toBe(200);
  // akun nonaktif tidak bisa login
  expect((await request.post('/api/login', { data: { email, password: 'password123' } })).status()).toBe(403);
});
