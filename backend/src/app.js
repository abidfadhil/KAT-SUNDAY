import express from 'express';
import cors from 'cors';
import { TEAM_MEMBERS } from './store.js';

/**
 * Creates the Express application with environment-driven configuration.
 */
export function createApp(config, store) {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
    })
  );
  app.use(express.json());

  if (config.logLevel === 'debug') {
    app.use((req, _res, next) => {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
      next();
    });
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: config.appName,
      env: config.nodeEnv,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/team', (_req, res) => {
    res.json({ team: TEAM_MEMBERS });
  });

  app.post('/api/auth/register', (req, res) => {
    const nama = String(req.body?.nama || '').trim();
    const nim = String(req.body?.nim || '').trim();
    const password = String(req.body?.password || '');

    if (!nama || !nim) {
      return res.status(400).json({ message: 'Nama dan NIM wajib diisi.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Kata sandi minimal 8 karakter.' });
    }
    if (nim.toLowerCase() === config.adminNim) {
      return res.status(400).json({ message: 'NIM tersebut dicadangkan untuk admin.' });
    }

    const result = store.update((data) => {
      const exists = data.users.some((u) => u.nim.toLowerCase() === nim.toLowerCase());
      if (exists) {
        return { error: 'NIM sudah terdaftar.' };
      }
      const user = { nama, nim, password, role: 'mhs', createdAt: new Date().toISOString() };
      data.users.push(user);
      return { user: { nama: user.nama, nim: user.nim, role: user.role } };
    });

    if (result.error) {
      return res.status(409).json({ message: result.error });
    }
    return res.status(201).json({ message: 'Akun dibuat. Silakan masuk.', user: result.user });
  });

  app.post('/api/auth/login', (req, res) => {
    const nim = String(req.body?.nim || '').trim();
    const password = String(req.body?.password || '');

    if (!nim || !password) {
      return res.status(400).json({ message: 'NIM dan kata sandi wajib diisi.' });
    }

    if (nim.toLowerCase() === config.adminNim) {
      return res.json({ user: { nama: 'Admin', nim: config.adminNim, role: 'admin' } });
    }

    const data = store.read();
    const registered = data.users.find((u) => u.nim.toLowerCase() === nim.toLowerCase());
    if (registered) {
      if (registered.password !== password) {
        return res.status(401).json({ message: 'NIM atau kata sandi salah.' });
      }
      return res.json({
        user: { nama: registered.nama, nim: registered.nim, role: registered.role },
      });
    }

    if (!config.allowDemoLogin) {
      return res.status(401).json({ message: 'Akun tidak ditemukan. Silakan daftar terlebih dahulu.' });
    }

    return res.json({
      user: { nama: `Mahasiswa ${nim}`, nim, role: 'mhs' },
    });
  });

  app.get('/api/users', (_req, res) => {
    const data = store.read();
    const users = data.users.map(({ nama, nim, role, createdAt }) => ({
      nama,
      nim,
      role,
      createdAt,
    }));
    res.json({ users });
  });

  app.get('/api/categories', (_req, res) => {
    const data = store.read();
    const categories = data.categories.map((name) => ({
      name,
      count: data.items.filter((item) => item.kat === name).length,
    }));
    res.json({ categories, names: data.categories });
  });

  app.post('/api/categories', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      return res.status(400).json({ message: 'Nama kategori wajib diisi.' });
    }
    const result = store.update((data) => {
      if (data.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
        return { error: 'Kategori sudah ada.' };
      }
      data.categories.push(name);
      return { name };
    });
    if (result.error) {
      return res.status(409).json({ message: result.error });
    }
    return res.status(201).json({ message: 'Kategori ditambahkan.', category: result.name });
  });

  app.get('/api/items', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const kat = String(req.query.kat || '').trim();
    const tipe = String(req.query.tipe || '').trim();

    const data = store.read();
    const items = data.items.filter(
      (item) =>
        (!q || `${item.nama} ${item.desk} ${item.lok}`.toLowerCase().includes(q)) &&
        (!kat || item.kat === kat) &&
        (!tipe || item.tipe === tipe)
    );
    res.json({ items });
  });

  app.get('/api/items/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const data = store.read();
    const item = data.items.find((entry) => entry.id === id);
    if (!item) {
      return res.status(404).json({ message: 'Barang tidak ditemukan.' });
    }
    return res.json({ item });
  });

  app.post('/api/items', (req, res) => {
    const nama = String(req.body?.nama || '').trim();
    const lok = String(req.body?.lok || '').trim();
    const desk = String(req.body?.desk || '').trim() || '-';
    const tgl = String(req.body?.tgl || '').trim() || '-';
    const tipe = req.body?.tipe === 'ditemukan' ? 'ditemukan' : 'hilang';
    const kat = String(req.body?.kat || '').trim() || 'Lainnya';
    const pel = String(req.body?.pel || '').trim() || 'Anonim';

    if (!nama || !lok) {
      return res.status(400).json({ message: 'Nama barang dan lokasi wajib diisi.' });
    }

    const item = store.update((data) => {
      const created = {
        id: data.nid++,
        nama,
        desk,
        lok,
        tgl,
        tipe,
        status: 'aktif',
        kat,
        pel,
      };
      data.items.unshift(created);
      return created;
    });

    return res.status(201).json({ message: 'Laporan terkirim.', item });
  });

  app.delete('/api/items/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const removed = store.update((data) => {
      const index = data.items.findIndex((item) => item.id === id);
      if (index === -1) return false;
      data.items.splice(index, 1);
      return true;
    });

    if (!removed) {
      return res.status(404).json({ message: 'Barang tidak ditemukan.' });
    }
    return res.json({ message: 'Laporan dihapus.' });
  });

  app.get('/api/claims', (req, res) => {
    const pengklaim = String(req.query.pengklaim || '').trim();
    const data = store.read();
    const claims = pengklaim
      ? data.claims.filter((claim) => claim.pengklaim === pengklaim)
      : data.claims;
    res.json({ claims });
  });

  app.post('/api/claims', (req, res) => {
    const itemId = Number.parseInt(req.body?.item, 10);
    const pengklaim = String(req.body?.pengklaim || '').trim();
    const bukti = String(req.body?.bukti || '').trim();

    if (!bukti) {
      return res.status(400).json({ message: 'Bukti kepemilikan wajib diisi.' });
    }
    if (!pengklaim || Number.isNaN(itemId)) {
      return res.status(400).json({ message: 'Data klaim tidak valid.' });
    }

    const result = store.update((data) => {
      const item = data.items.find((entry) => entry.id === itemId);
      if (!item) return { status: 404, error: 'Barang tidak ditemukan.' };
      if (item.tipe !== 'ditemukan' || item.status !== 'aktif') {
        return { status: 400, error: 'Barang ini tidak dapat diklaim.' };
      }
      const duplicate = data.claims.some(
        (claim) => claim.item === itemId && claim.pengklaim === pengklaim
      );
      if (duplicate) {
        return { status: 409, error: 'Anda sudah mengajukan klaim untuk barang ini.' };
      }

      const num = data.nc++;
      const claim = {
        id: `K-${String(num).padStart(2, '0')}`,
        item: itemId,
        pengklaim,
        bukti,
        status: 'menunggu',
      };
      data.claims.push(claim);
      return { claim };
    });

    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }
    return res.status(201).json({
      message: 'Klaim terkirim, menunggu verifikasi admin.',
      claim: result.claim,
    });
  });

  app.patch('/api/claims/:id', (req, res) => {
    const claimId = req.params.id;
    const status = req.body?.status;

    if (!['disetujui', 'ditolak'].includes(status)) {
      return res.status(400).json({ message: 'Status klaim harus disetujui atau ditolak.' });
    }

    const result = store.update((data) => {
      const claim = data.claims.find((entry) => entry.id === claimId);
      if (!claim) return null;
      claim.status = status;
      if (status === 'disetujui') {
        const item = data.items.find((entry) => entry.id === claim.item);
        if (item) {
          item.status = 'dikembalikan';
        }
      }
      return claim;
    });

    if (!result) {
      return res.status(404).json({ message: 'Klaim tidak ditemukan.' });
    }
    return res.json({
      message: status === 'disetujui' ? 'Klaim disetujui.' : 'Klaim ditolak.',
      claim: result,
    });
  });

  app.delete('/api/claims/:id', (req, res) => {
    const claimId = req.params.id;
    const removed = store.update((data) => {
      const index = data.claims.findIndex((entry) => entry.id === claimId);
      if (index === -1) return false;
      data.claims.splice(index, 1);
      return true;
    });

    if (!removed) {
      return res.status(404).json({ message: 'Klaim tidak ditemukan.' });
    }
    return res.json({ message: 'Klaim dibatalkan.' });
  });

  app.get('/api/stats', (_req, res) => {
    const data = store.read();
    const activeByType = (tipe) =>
      data.items.filter((item) => item.tipe === tipe && item.status === 'aktif').length;

    res.json({
      hilang: activeByType('hilang'),
      ditemukan: activeByType('ditemukan'),
      dikembalikan: data.items.filter((item) => item.status === 'dikembalikan').length,
      klaimMenunggu: data.claims.filter((claim) => claim.status === 'menunggu').length,
      byCategory: data.categories.map((name) => ({
        name,
        count: data.items.filter((item) => item.kat === name).length,
      })),
    });
  });

  app.use((err, _req, res, _next) => {
    console.error(err.message);
    res.status(500).json({ message: err.message || 'Internal Server Error' });
  });

  return app;
}
