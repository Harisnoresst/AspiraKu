import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { api, apiErrorMessage } from './api';

// localStorage tiruan (Jest jalan di Node, bukan browser)
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  },
});

// server palsu: tidak menyentuh database asli
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => store.clear());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const url = 'http://localhost/api';

async function tangkapError(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return e;
  }
  throw new Error('request seharusnya gagal');
}

describe('Integration: api + server (MSW)', () => {
  it('login berhasil mengembalikan token', async () => {
    server.use(http.post(`${url}/login`, () => HttpResponse.json({ token: 'abc' })));
    const res = await api.post('/login', { email: 'a@b.com', password: 'x' });
    expect(res.data.token).toBe('abc');
  });

  it('token tersimpan ikut dikirim di header', async () => {
    store.set('token', 'abc');
    let header: string | null = null;
    server.use(http.get(`${url}/me`, ({ request }) => {
      header = request.headers.get('authorization');
      return HttpResponse.json({});
    }));
    await api.get('/me');
    expect(header).toBe('Bearer abc');
  });

  it('respons 401 menghapus token dan user', async () => {
    store.set('token', 'abc');
    store.set('user', '{}');
    server.use(http.get(`${url}/me`, () => new HttpResponse(null, { status: 401 })));
    await tangkapError(api.get('/me'));
    expect(store.has('token')).toBe(false);
    expect(store.has('user')).toBe(false);
  });

  it('422 menampilkan pesan validasi pertama', async () => {
    server.use(http.post(`${url}/login`, () =>
      HttpResponse.json({ errors: { email: ['Email atau password salah.'] } }, { status: 422 })));
    const e = await tangkapError(api.post('/login'));
    expect(apiErrorMessage(e)).toBe('Email atau password salah.');
  });

  it('menampilkan message dari server', async () => {
    server.use(http.get(`${url}/me`, () => HttpResponse.json({ message: 'Ditolak' }, { status: 403 })));
    expect(apiErrorMessage(await tangkapError(api.get('/me')))).toBe('Ditolak');
  });

  it('server error tanpa pesan', async () => {
    server.use(http.get(`${url}/me`, () => HttpResponse.json({}, { status: 500 })));
    expect(apiErrorMessage(await tangkapError(api.get('/me')))).toBe('Terjadi kesalahan koneksi ke server.');
  });

  it('error selain dari axios', () => {
    expect(apiErrorMessage(new Error('x'))).toBe('Terjadi kesalahan yang tidak diketahui.');
  });
});
