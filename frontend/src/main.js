import './styles.css';
import { config } from './config.js';
import { api } from './api.js';

const STORAGE_KEY = 'kat_sunday_user';

const TEAM_FALLBACK = [
  { init: 'YD', nama: 'Damanik, Yohanes Geovan Ondova', nim: '103112400022' },
  { init: 'PB', nama: 'Pratama Bintang Daniswara', nim: '103112400051' },
  { init: 'AF', nama: 'Abid Fadhilah Mustofa', nim: '103112400046' },
  { init: 'RL', nama: 'Raja Muhammad Lufthi', nim: '103112400027' },
];

function loadSavedUser() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveUser(user) {
  try {
    if (user) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}

const initialUser = loadSavedUser();

const S = {
  user: initialUser,
  screen: initialUser ? (initialUser.role === 'admin' ? 'dash' : 'beranda') : 'login',
  tab: 'dash',
  sel: null,
  q: '',
  fc: '',
  ft: '',
  msg: '',
  err: false,
  busy: false,
  apiStatus: 'memeriksa...',
  apiEnv: config.appEnv,
  categories: ['Dompet', 'KTM', 'Elektronik', 'Botol', 'Lainnya'],
  categoryCounts: [],
  items: [],
  claims: [],
  users: [],
  stats: null,
  team: TEAM_FALLBACK,
};

const $ = (selector) => document.querySelector(selector);
const esc = (str) =>
  String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isAdmin = () => S.user && S.user.role === 'admin';
const tag = (t) =>
  t === 'hilang'
    ? '<span class="tg h">HILANG</span>'
    : t === 'ditemukan'
      ? '<span class="tg f">DITEMUKAN</span>'
      : '';
const cst = (s) =>
  s === 'menunggu'
    ? '<span class="tg w">Menunggu</span>'
    : s === 'disetujui'
      ? '<span class="tg f">Disetujui</span>'
      : '<span class="tg h">Ditolak</span>';
const fld = (id, l, ph, t = 'text') =>
  `<div><label for="${id}">${l}</label><input id="${id}" type="${t}" placeholder="${ph}" autocomplete="off"></div>`;
const msg = () => {
  const m = S.msg ? `<div class="msg ${S.err ? 'err' : ''}" role="status">${esc(S.msg)}</div>` : '';
  S.msg = '';
  S.err = false;
  return m;
};
const val = (id) => ($('#' + id) || { value: '' }).value.trim();
const say = (m, er = false) => {
  S.msg = m;
  S.err = !!er;
};

const navHTML = () =>
  '<nav class="top">' +
  [
    ['beranda', 'Beranda'],
    ['lapor', 'Lapor Barang'],
    ['klaimku', 'Klaim Saya'],
    ['kelompok', 'Kelompok'],
    ['out', 'Keluar'],
  ]
    .map(
      ([k, l]) =>
        `<button data-act="${k === 'out' ? 'logout' : 'go'}" data-id="${k}" class="${S.screen === k ? 'on' : ''}">${l}</button>`
    )
    .join('') +
  '</nav>';

const footerHTML = () =>
  `<footer class="env-bar"><span>${esc(config.appName)} · Env: <b>${esc(config.appEnv)}</b></span><span>API (${esc(config.apiBaseUrl)}): <b>${esc(S.apiStatus)}</b></span></footer>`;

const shell = (title, body, nav, right = '') =>
  `<header class="bar"><span class="brand">${esc(config.appName)}</span>${nav ? navHTML() : ''}${right}</header>${
    isAdmin()
      ? `<div class="tabs">${[
          ['dash', 'Dashboard'],
          ['brg', 'Barang'],
          ['klm', 'Klaim'],
          ['kat', 'Kategori'],
          ['usr', 'Pengguna'],
          ['kelompok', 'Kelompok'],
        ]
          .map(([k, l]) => `<button data-act="tab" data-id="${k}" class="${S.tab === k ? 'on' : ''}">${l}</button>`)
          .join('')}</div>`
      : ''
  }<div class="bd ${['lapor', 'detail', 'klaimku'].includes(S.screen) && !isAdmin() ? 'nr' : ''}">${
    title === 'Admin' ? '' : `<h1>${title}</h1>`
  }${body}</div>${footerHTML()}`;

function filteredItems() {
  const q = S.q.toLowerCase();
  return S.items.filter(
    (i) =>
      (!q || `${i.nama} ${i.desk} ${i.lok}`.toLowerCase().includes(q)) &&
      (!S.fc || i.kat === S.fc) &&
      (!S.ft || i.tipe === S.ft)
  );
}

function listHTML() {
  const r = filteredItems();
  return r.length
    ? r
        .map(
          (i) =>
            `<div class="card"><div class="img">Foto barang</div><div class="row"><b>${esc(i.nama)}</b>${tag(i.tipe)}</div><div class="sub">${esc(i.lok)} · ${esc(i.tgl)}${i.status === 'dikembalikan' ? ' · Sudah dikembalikan' : ''}</div><button class="btn o" data-act="open" data-id="${i.id}">Detail</button></div>`
        )
        .join('')
    : '<div class="sub">Tidak ada barang yang cocok.</div>';
}

const opt = (a, v, all) =>
  `<option value="">${all}</option>` + a.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');

const V = {
  login: () =>
    `<header class="bar"><span class="brand">${esc(config.appName)}</span><button class="kx" data-act="go" data-id="kelompok">Kelompok</button></header><div class="bd form"><div style="height:8px"></div><h1>Masuk ke ${esc(config.appName)}</h1>${msg()}${fld('nim', 'NIM', 'NIM')}${fld('pw', 'Kata Sandi', 'Kata sandi', 'password')}<div class="row"><label style="margin:0;display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox"> Ingat saya</label><button class="lnk" data-act="lupa">Lupa kata sandi?</button></div><button class="btn" data-act="login" ${S.busy ? 'disabled' : ''}>Masuk</button>${
      config.enableDemoHint
        ? '<div class="sub" style="text-align:center">Demo: NIM <b>admin</b> masuk sebagai admin, NIM lain sebagai mahasiswa.</div>'
        : ''
    }<div style="text-align:center">Belum punya akun? <button class="lnk" data-act="go" data-id="register">Daftar</button></div><div style="text-align:center"><button class="lnk" data-act="go" data-id="kelompok">Profil Kelompok Sunday</button></div></div>${footerHTML()}`,

  register: () =>
    `<header class="bar"><span class="brand">${esc(config.appName)}</span><button class="kx" data-act="go" data-id="kelompok">Kelompok</button></header><div class="bd form"><h1>Buat Akun Baru</h1>${msg()}${fld('rn', 'Nama Lengkap', 'Nama Anda')}${fld('nim', 'NIM', 'NIM')}${fld('pw', 'Kata Sandi', 'Minimal 8 karakter', 'password')}${fld('pw2', 'Konfirmasi Kata Sandi', 'Ulangi kata sandi', 'password')}<button class="btn" data-act="register" ${S.busy ? 'disabled' : ''}>Daftar</button><div style="text-align:center">Sudah punya akun? <button class="lnk" data-act="go" data-id="login">Masuk</button></div></div>${footerHTML()}`,

  beranda: () =>
    shell(
      'Beranda',
      `${msg()}<div class="tb"><input type="text" id="q" placeholder="Cari barang..." value="${esc(S.q)}" aria-label="Cari barang"><div class="row"><select id="fc" aria-label="Kategori">${opt(S.categories, S.fc, 'Semua kategori')}</select><select id="ft" aria-label="Status"><option value="">Semua status</option><option value="hilang" ${S.ft === 'hilang' ? 'selected' : ''}>Hilang</option><option value="ditemukan" ${S.ft === 'ditemukan' ? 'selected' : ''}>Ditemukan</option></select></div></div><div id="list" class="gl">${listHTML()}</div><button class="btn" data-act="go" data-id="lapor">+ Lapor Barang</button>`,
      1
    ),

  lapor: () =>
    shell(
      'Lapor Barang',
      `${msg()}<div><label>Jenis laporan</label><div class="row" style="justify-content:flex-start;gap:24px"><label style="margin:0;font-weight:400;display:flex;gap:8px;align-items:center;min-height:44px"><input type="radio" name="tp" value="hilang" checked> Hilang</label><label style="margin:0;font-weight:400;display:flex;gap:8px;align-items:center;min-height:44px"><input type="radio" name="tp" value="ditemukan"> Ditemukan</label></div></div>${fld('nm', 'Nama barang', 'mis. Dompet hitam')}<div><label for="kt">Kategori</label><select id="kt">${S.categories.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div><div><label for="ds">Deskripsi</label><textarea id="ds" placeholder="Ciri-ciri barang..."></textarea></div>${fld('lk', 'Lokasi', 'mis. Perpustakaan lantai 1')}${fld('tg', 'Tanggal', '', 'date')}<div class="row"><button class="btn o" data-act="go" data-id="beranda">Batal</button><button class="btn" data-act="lapor" ${S.busy ? 'disabled' : ''}>Kirim Laporan</button></div>`,
      1
    ),

  detail: () => {
    const i = S.items.find((x) => x.id === S.sel);
    if (!i) {
      S.screen = 'beranda';
      return V.beranda();
    }
    const own = S.user && S.user.nama === i.pel;
    const mine = S.user && S.claims.find((c) => c.item === i.id && c.pengklaim === S.user.nama);
    return shell(
      'Detail Barang',
      `${msg()}<div class="img" style="height:150px">Foto barang</div><div class="row"><h1>${esc(i.nama)}</h1>${tag(i.tipe)}</div><div class="sub" style="font-size:14px;line-height:1.7">Kategori: ${esc(i.kat)}<br>Lokasi: ${esc(i.lok)}<br>Tanggal: ${esc(i.tgl)}<br>Pelapor: ${esc(i.pel)}<br>${esc(i.desk)}</div>${
        own || isAdmin() ? `<button class="btn o" data-act="hapus" data-id="${i.id}">Hapus laporan</button>` : ''
      }${
        i.tipe === 'ditemukan' && i.status === 'aktif' && !own && !mine
          ? `<div><label for="bk">Ajukan Klaim</label><textarea id="bk" placeholder="Jelaskan bukti kepemilikan (ciri khusus, isi dompet, dll.)"></textarea></div><button class="btn" data-act="klaim" ${S.busy ? 'disabled' : ''}>Kirim Klaim</button>`
          : ''
      }${mine ? `<div class="row"><span class="sub">Status klaim Anda:</span>${cst(mine.status)}</div>` : ''}${
        i.status === 'dikembalikan' ? '<div class="msg">Barang ini sudah dikembalikan.</div>' : ''
      }<button class="btn o" data-act="go" data-id="beranda">Kembali</button>`,
      1
    );
  },

  klaimku: () => {
    const c = S.user ? S.claims.filter((x) => x.pengklaim === S.user.nama) : [];
    return shell(
      'Klaim Saya',
      `${msg()}${
        c.length
          ? c
              .map((x) => {
                const i = S.items.find((y) => y.id === x.item);
                return `<div class="card"><div class="row"><b>${esc(x.id)} · ${esc(i ? i.nama : '(barang dihapus)')}</b>${cst(x.status)}</div><div class="sub">Bukti: ${esc(x.bukti)}</div>${
                  x.status === 'menunggu' ? `<button class="btn o" data-act="batal" data-id="${esc(x.id)}">Batalkan klaim</button>` : ''
                }</div>`;
              })
              .join('')
          : '<div class="sub">Belum ada klaim. Buka detail barang yang ditemukan lalu ajukan klaim.</div>'
      }`,
      1
    );
  },

  dash: () => {
    const stats = S.stats || {
      hilang: S.items.filter((i) => i.tipe === 'hilang' && i.status === 'aktif').length,
      ditemukan: S.items.filter((i) => i.tipe === 'ditemukan' && i.status === 'aktif').length,
      dikembalikan: S.items.filter((i) => i.status === 'dikembalikan').length,
      klaimMenunggu: S.claims.filter((c) => c.status === 'menunggu').length,
      byCategory: S.categories.map((name) => ({
        name,
        count: S.items.filter((i) => i.kat === name).length,
      })),
    };
    const mx = Math.max(1, ...stats.byCategory.map((c) => c.count));
    const st = (a, b) => `<div class="card" style="gap:4px"><div class="st">${a}</div><div class="sub">${b}</div></div>`;
    return shell(
      'Admin',
      `${msg()}<div class="grid">${st(stats.hilang, 'Barang Hilang')}${st(stats.ditemukan, 'Barang Ditemukan')}${st(stats.dikembalikan, 'Sudah Dikembalikan')}${st(stats.klaimMenunggu, 'Klaim Menunggu')}</div><div class="card"><b>Barang per kategori</b><div class="chart">${stats.byCategory
        .map(
          (c) =>
            `<div><span>${c.count}</span><i style="height:${(c.count / mx) * 120}px"></i>${esc(c.name.slice(0, 6))}</div>`
        )
        .join('')}</div></div>`,
      0,
      '<button class="kx" data-act="logout">Keluar</button>'
    );
  },

  brg: () =>
    shell(
      'Admin',
      `${msg()}<b>Kelola Barang</b>${
        S.items
          .map(
            (i) =>
              `<div class="card"><div class="row"><b>${esc(i.nama)}</b>${tag(i.tipe)}</div><div class="sub">${esc(i.kat)} · ${esc(i.pel)} · ${esc(i.status)}</div><button class="btn o" data-act="hapus" data-id="${i.id}">Hapus</button></div>`
          )
          .join('') || '<div class="sub">Belum ada barang.</div>'
      }`,
      0,
      '<button class="kx" data-act="logout">Keluar</button>'
    ),

  klm: () =>
    shell(
      'Admin',
      `${msg()}<b>Verifikasi Klaim</b>${
        S.claims
          .map((c) => {
            const i = S.items.find((y) => y.id === c.item);
            return `<div class="card"><div class="row"><b>${esc(c.id)} · ${esc(i ? i.nama : '(dihapus)')}</b>${cst(c.status)}</div><div class="sub">Pengklaim: ${esc(c.pengklaim)} · Bukti: ${esc(c.bukti)}</div>${
              c.status === 'menunggu'
                ? `<div class="row"><button class="btn g" data-act="setuju" data-id="${esc(c.id)}">Setujui</button><button class="btn o" data-act="tolak" data-id="${esc(c.id)}">Tolak</button></div>`
                : ''
            }</div>`;
          })
          .join('') || '<div class="sub">Belum ada klaim.</div>'
      }<div class="sub">Disetujui: status barang menjadi “Sudah dikembalikan”. Ditolak: barang tetap aktif.</div>`,
      0,
      '<button class="kx" data-act="logout">Keluar</button>'
    ),

  kat: () =>
    shell(
      'Admin',
      `${msg()}<b>Kelola Kategori</b><div class="inline-form"><input type="text" id="newkat" placeholder="Tambah kategori baru..."><button class="btn" data-act="addkat">Tambah</button></div>${(S.categoryCounts.length
        ? S.categoryCounts
        : S.categories.map((name) => ({ name, count: S.items.filter((i) => i.kat === name).length }))
      )
        .map((c) => `<div class="card"><b>${esc(c.name)}</b><div class="sub">${c.count} barang</div></div>`)
        .join('')}`,
      0,
      '<button class="kx" data-act="logout">Keluar</button>'
    ),

  usr: () =>
    shell(
      'Admin',
      `${msg()}<b>Kelola Pengguna</b>${
        S.users.length
          ? S.users
              .map(
                (u) =>
                  `<div class="card"><div class="row"><b>${esc(u.nama)}</b><span class="tg f">${esc(u.role.toUpperCase())}</span></div><div class="sub">NIM ${esc(u.nim)}</div></div>`
              )
              .join('')
          : '<div class="sub">Belum ada pengguna yang mendaftar lewat halaman Register.</div>'
      }`,
      0,
      '<button class="kx" data-act="logout">Keluar</button>'
    ),

  kelompok: () => {
    const content = `<div class="sub" style="font-size:14px">CAK3EAB3 Komputasi Awan dan Terdistribusi · IF-12-01 · S1 Informatika, Telkom University Purwokerto</div><div class="team-grid">${S.team
      .map(
        (m) =>
          `<div class="member"><div class="av">${esc(m.init)}</div><div class="member-info"><b>${esc(m.nama)}</b><span class="sub">NIM ${esc(m.nim)}</span></div></div>`
      )
      .join('')}</div><div class="sub">Halaman statis: <a href="profil.html" style="color:var(--acc);font-weight:600">profil.html</a></div>`;

    if (isAdmin()) {
      return shell('Admin', '<h1>Kelompok Sunday</h1>' + content, 0, '<button class="kx" data-act="logout">Keluar</button>');
    }
    if (S.user) {
      return shell(
        'Kelompok Sunday',
        content + '<button class="btn o" data-act="go" data-id="beranda">Kembali ke Beranda</button>',
        1
      );
    }
    return shell(
      'Kelompok Sunday',
      content + '<button class="btn o" data-act="go" data-id="login">Kembali ke Halaman Masuk</button>',
      0,
      '<button class="kx" data-act="go" data-id="login">Masuk</button>'
    );
  },
};

function render() {
  const view =
    isAdmin() &&
    ['dash', 'brg', 'klm', 'kat', 'usr', 'kelompok'].includes(S.tab) &&
    !['login', 'register'].includes(S.screen)
      ? V[S.tab]
      : V[S.screen];
  $('#app').innerHTML = view();
}

async function syncData() {
  try {
    const [healthData, catData, itemData, claimData, teamData] = await Promise.all([
      api.health(),
      api.getCategories(),
      api.getItems(),
      api.getClaims(),
      api.getTeam(),
    ]);
    S.apiStatus = `terhubung (${healthData.env})`;
    S.categories = catData.names;
    S.categoryCounts = catData.categories;
    S.items = itemData.items;
    S.claims = claimData.claims;
    S.team = teamData.team;

    if (isAdmin()) {
      const [statsData, usersData] = await Promise.all([api.getStats(), api.getUsers()]);
      S.stats = statsData;
      S.users = usersData.users;
    }
  } catch (err) {
    S.apiStatus = 'offline';
    if (S.user) {
      say(err.message, true);
    }
  }
}

const A = {
  go: async (id) => {
    S.screen = id;
    if (S.user && ['beranda', 'klaimku', 'detail'].includes(id)) {
      await syncData();
    }
  },
  tab: async (id) => {
    S.tab = id;
    await syncData();
  },
  lupa: () => {
    say('Fitur lupa kata sandi belum tersedia.', true);
  },
  login: async () => {
    const nim = val('nim');
    const password = val('pw');
    if (!nim || !password) return say('NIM dan kata sandi wajib diisi.', true);
    S.busy = true;
    render();
    try {
      const res = await api.login({ nim, password });
      S.user = res.user;
      saveUser(S.user);
      S.screen = isAdmin() ? 'dash' : 'beranda';
      S.tab = 'dash';
      await syncData();
    } catch (err) {
      say(err.message, true);
    } finally {
      S.busy = false;
    }
  },
  register: async () => {
    const nama = val('rn');
    const nim = val('nim');
    const password = val('pw');
    const password2 = val('pw2');
    if (!nama || !nim) return say('Nama dan NIM wajib diisi.', true);
    if (password.length < 8) return say('Kata sandi minimal 8 karakter.', true);
    if (password !== password2) return say('Konfirmasi kata sandi tidak sama.', true);
    S.busy = true;
    render();
    try {
      const res = await api.register({ nama, nim, password });
      S.screen = 'login';
      say(res.message);
    } catch (err) {
      say(err.message, true);
    } finally {
      S.busy = false;
    }
  },
  logout: () => {
    S.user = null;
    saveUser(null);
    S.screen = 'login';
  },
  open: (id) => {
    S.sel = +id;
    S.screen = 'detail';
  },
  lapor: async () => {
    const nama = val('nm');
    const lok = val('lk');
    if (!nama || !lok) return say('Nama barang dan lokasi wajib diisi.', true);
    const tipe = document.querySelector('input[name=tp]:checked').value;
    S.busy = true;
    render();
    try {
      const res = await api.createItem({
        nama,
        desk: val('ds') || '-',
        lok,
        tgl: val('tg') || '-',
        tipe,
        kat: val('kt'),
        pel: S.user.nama,
      });
      await syncData();
      S.screen = 'beranda';
      say(res.message);
    } catch (err) {
      say(err.message, true);
    } finally {
      S.busy = false;
    }
  },
  hapus: async (id) => {
    try {
      const res = await api.deleteItem(+id);
      await syncData();
      S.screen = isAdmin() ? 'dash' : 'beranda';
      say(res.message);
    } catch (err) {
      say(err.message, true);
    }
  },
  klaim: async () => {
    const bukti = val('bk');
    if (!bukti) return say('Bukti kepemilikan wajib diisi.', true);
    S.busy = true;
    render();
    try {
      const res = await api.createClaim({
        item: S.sel,
        pengklaim: S.user.nama,
        bukti,
      });
      await syncData();
      say(res.message);
    } catch (err) {
      say(err.message, true);
    } finally {
      S.busy = false;
    }
  },
  batal: async (id) => {
    try {
      const res = await api.cancelClaim(id);
      await syncData();
      say(res.message);
    } catch (err) {
      say(err.message, true);
    }
  },
  setuju: async (id) => {
    try {
      const res = await api.updateClaimStatus(id, 'disetujui');
      await syncData();
      say(res.message);
    } catch (err) {
      say(err.message, true);
    }
  },
  tolak: async (id) => {
    try {
      const res = await api.updateClaimStatus(id, 'ditolak');
      await syncData();
      say(res.message);
    } catch (err) {
      say(err.message, true);
    }
  },
  addkat: async () => {
    const name = val('newkat');
    if (!name) return say('Nama kategori wajib diisi.', true);
    try {
      const res = await api.createCategory(name);
      await syncData();
      say(res.message);
    } catch (err) {
      say(err.message, true);
    }
  },
};

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-act]');
  if (!b) return;
  await A[b.dataset.act](b.dataset.id);
  render();
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'q') {
    S.q = ev.target.value;
    $('#list').innerHTML = listHTML();
  }
});

document.addEventListener('change', (ev) => {
  if (ev.target.id === 'fc' || ev.target.id === 'ft') {
    S[ev.target.id] = ev.target.value;
    $('#list').innerHTML = listHTML();
  }
});

(async () => {
  render();
  await syncData();
  render();
})();
