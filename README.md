# Campus Lost & Found — Kelompok Sunday (Tugas 13: Twelve-Factor App)

Aplikasi web **Campus Lost & Found** untuk melapor, mencari, dan mengklaim barang hilang di kampus (mata kuliah **CAK3EAB3 Komputasi Awan dan Terdistribusi**, Kelas IF-12-01, Universitas Telkom).

Repositori ini mengimplementasikan kode **Front-End** dan **Back-End** menggunakan 3 prinsip **Twelve-Factor App Methodologies**:

## 1. Codebase (One Codebase, Many Deploys)
- Seluruh kode dikelola dalam satu repositori Git (`https://github.com/abidfadhil/KAT-SUNDAY`) dengan pemisahan komponen `frontend/` dan `backend/`.
- File hasil build, dependensi lokal (`node_modules/`), data runtime, serta konfigurasi environment sensitif (`.env`) dikecualikan dari Git melalui `.gitignore`.
- Kode yang sama dapat di-deploy ke environment `development`, `staging`, maupun `production` tanpa mengubah source code (cukup mengganti environment variables; tersedia pula `backend/Procfile` dan `frontend/vercel.json`).

## 2. Dependencies (Explicitly Declare and Isolate)
- **Back-End (`backend/package.json` & `backend/package-lock.json`)**:
  - Dependensi dideklarasikan secara eksplisit: `express`, `cors`, `dotenv`.
  - Tidak bergantung pada package global sistem.
- **Front-End (`frontend/package.json` & `frontend/package-lock.json`)**:
  - Dependensi dideklarasikan secara eksplisit: `axios` (`dependencies`) dan `vite` (`devDependencies`).

## 3. Development Configuration (Store Config in the Environment)
- **Back-End (`backend/.env.example` → `backend/.env`, dibaca oleh `backend/src/config.js`)**:
  - `NODE_ENV`, `HOST`, `PORT`, `APP_NAME`, `CORS_ORIGIN`, `DATA_FILE`, `ADMIN_NIM`, `ALLOW_DEMO_LOGIN`, `LOG_LEVEL`.
- **Front-End (`frontend/.env.example` → `frontend/.env`, dibaca oleh `frontend/src/config.js` & `frontend/vite.config.js`)**:
  - `VITE_APP_NAME`, `VITE_APP_ENV`, `VITE_API_BASE_URL`, `VITE_API_TIMEOUT_MS`, `VITE_ENABLE_DEMO_HINT`, `VITE_PORT`.

---

## Struktur Direktori
- `backend/` — REST API Express.js (`src/config.js`, `src/store.js`, `src/app.js`, `src/server.js`, `tests/api.test.js`)
- `frontend/` — Aplikasi Front-End modular berbasis Vite (`index.html`, `profil.html`, `src/config.js`, `src/api.js`, `src/main.js`, `src/styles.css`)
- `KAT-SUNDAY/` — Prototipe statis awal (in-memory)

## Cara Menjalankan (Development)

### 1. Back-End
```bash
cd backend
cp .env.example .env   # atau salin manual di Windows
npm install
npm run dev
```
Server berjalan di `http://localhost:3001` (endpoint health: `GET /api/health`).
Untuk menjalankan automated test:
```bash
npm test
```

### 2. Front-End
```bash
cd frontend
cp .env.example .env   # atau salin manual di Windows
npm install
npm run dev
```
Aplikasi web berjalan di `http://localhost:5173`.
Untuk build production:
```bash
npm run build
```

## Anggota Kelompok Sunday
- **Damanik, Yohanes Geovan Ondova** (103112400022)
- **Pratama Bintang Daniswara** (103112400051)
- **Abid Fadhilah Mustofa** (103112400046)
- **Raja Muhammad Lufthi** (103112400027)
