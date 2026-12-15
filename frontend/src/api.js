import axios from 'axios';
import { config } from './config.js';

const client = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: config.apiTimeoutMs,
  headers: {
    'Content-Type': 'application/json',
  },
});

function extractMessage(error) {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.code === 'ECONNABORTED') {
    return 'Permintaan ke server timeout.';
  }
  return 'Gagal terhubung ke server API. Pastikan backend sedang berjalan.';
}

async function request(promise) {
  try {
    const response = await promise;
    return response.data;
  } catch (error) {
    throw new Error(extractMessage(error));
  }
}

export const api = {
  health: () => request(client.get('/health')),
  getTeam: () => request(client.get('/team')),
  login: (payload) => request(client.post('/auth/login', payload)),
  register: (payload) => request(client.post('/auth/register', payload)),
  getUsers: () => request(client.get('/users')),
  getCategories: () => request(client.get('/categories')),
  createCategory: (name) => request(client.post('/categories', { name })),
  getItems: (params = {}) => request(client.get('/items', { params })),
  createItem: (payload) => request(client.post('/items', payload)),
  deleteItem: (id) => request(client.delete(`/items/${id}`)),
  getClaims: (params = {}) => request(client.get('/claims', { params })),
  createClaim: (payload) => request(client.post('/claims', payload)),
  updateClaimStatus: (id, status) => request(client.patch(`/claims/${id}`, { status })),
  cancelClaim: (id) => request(client.delete(`/claims/${id}`)),
  getStats: () => request(client.get('/stats')),
};
