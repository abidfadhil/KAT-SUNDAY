import fs from 'node:fs';
import path from 'node:path';

export const TEAM_MEMBERS = [
  { init: 'YD', nama: 'Damanik, Yohanes Geovan Ondova', nim: '103112400022' },
  { init: 'PB', nama: 'Pratama Bintang Daniswara', nim: '103112400051' },
  { init: 'AF', nama: 'Abid Fadhilah Mustofa', nim: '103112400046' },
  { init: 'RL', nama: 'Raja Muhammad Lufthi', nim: '103112400027' },
];

function createSeedData() {
  return {
    categories: ['Dompet', 'KTM', 'Elektronik', 'Botol', 'Lainnya'],
    users: [],
    items: [
      {
        id: 1,
        nama: 'Dompet hitam',
        desk: 'Dompet kulit hitam, ada KTM di dalamnya.',
        lok: 'Perpustakaan Lt.1',
        tgl: '2026-11-12',
        tipe: 'ditemukan',
        status: 'aktif',
        kat: 'Dompet',
        pel: 'Budi',
      },
      {
        id: 2,
        nama: 'Botol tumbler',
        desk: 'Botol tumbler abu-abu dengan stiker.',
        lok: 'Gedung A',
        tgl: '2026-11-13',
        tipe: 'ditemukan',
        status: 'aktif',
        kat: 'Botol',
        pel: 'Sari',
      },
      {
        id: 3,
        nama: 'Kartu KTM',
        desk: 'KTM atas nama mahasiswa Informatika.',
        lok: 'Kantin',
        tgl: '2026-11-14',
        tipe: 'hilang',
        status: 'aktif',
        kat: 'KTM',
        pel: 'Andi',
      },
    ],
    claims: [
      {
        id: 'K-01',
        item: 1,
        pengklaim: 'Andi',
        bukti: 'Ciri + foto',
        status: 'menunggu',
      },
    ],
    nid: 4,
    nc: 2,
  };
}

/**
 * File-backed JSON store whose location is supplied via Twelve-Factor config.
 */
export function createStore(dataFilePath) {
  const dir = path.dirname(dataFilePath);

  function ensureInitialized() {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(dataFilePath)) {
      fs.writeFileSync(dataFilePath, JSON.stringify(createSeedData(), null, 2), 'utf8');
    }
  }

  function read() {
    ensureInitialized();
    const raw = fs.readFileSync(dataFilePath, 'utf8');
    return JSON.parse(raw);
  }

  function write(data) {
    ensureInitialized();
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), 'utf8');
    return data;
  }

  ensureInitialized();

  return {
    read,
    write,
    update(mutator) {
      const current = read();
      const result = mutator(current);
      write(current);
      return result;
    },
  };
}
