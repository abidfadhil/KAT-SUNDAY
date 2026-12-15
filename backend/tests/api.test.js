import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig } from '../src/config.js';
import { createStore } from '../src/store.js';
import { createApp } from '../src/app.js';

describe('Campus Lost & Found Backend API', () => {
  let server;
  let baseUrl;
  let tempDir;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kat-sunday-test-'));
    const dataFile = path.join(tempDir, 'store.json');
    const testConfig = loadConfig({
      NODE_ENV: 'test',
      PORT: '4001',
      CORS_ORIGIN: '*',
      DATA_FILE: dataFile,
      ADMIN_NIM: 'admin',
      ALLOW_DEMO_LOGIN: 'true',
      LOG_LEVEL: 'silent',
    });

    const store = createStore(testConfig.dataFile);
    const app = createApp(testConfig, store);

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('returns health check with environment metadata', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.env, 'test');
  });

  it('authenticates admin and registered student users', async () => {
    const adminRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nim: 'admin', password: 'secret' }),
    });
    assert.equal(adminRes.status, 200);
    const adminBody = await adminRes.json();
    assert.equal(adminBody.user.role, 'admin');

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama: 'Yohanes Geovan', nim: '103112400022', password: 'password123' }),
    });
    assert.equal(regRes.status, 201);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nim: '103112400022', password: 'password123' }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    assert.equal(loginBody.user.nama, 'Yohanes Geovan');
  });

  it('creates an item, submits a claim, and approves it', async () => {
    const itemRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Flashdisk 32GB',
        kat: 'Elektronik',
        desk: 'Warna merah',
        lok: 'Lab Jaringan',
        tgl: '2026-12-14',
        tipe: 'ditemukan',
        pel: 'Budi',
      }),
    });
    assert.equal(itemRes.status, 201);
    const { item } = await itemRes.json();

    const claimRes = await fetch(`${baseUrl}/api/claims`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        item: item.id,
        pengklaim: 'Yohanes Geovan',
        bukti: 'Ada folder tugas KAT',
      }),
    });
    assert.equal(claimRes.status, 201);
    const { claim } = await claimRes.json();

    const approveRes = await fetch(`${baseUrl}/api/claims/${claim.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'disetujui' }),
    });
    assert.equal(approveRes.status, 200);

    const updatedItemRes = await fetch(`${baseUrl}/api/items/${item.id}`);
    const updatedItemBody = await updatedItemRes.json();
    assert.equal(updatedItemBody.item.status, 'dikembalikan');
  });
});
