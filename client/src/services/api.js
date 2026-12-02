const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Request failed. Please try again.');
  }
  return data;
}

export async function fetchHealth() {
  const res = await fetch(`${API_URL}/health`);
  return handleResponse(res);
}

export async function fetchItems(type = '') {
  const query = type ? `?type=${encodeURIComponent(type)}` : '';
  const res = await fetch(`${API_URL}/items${query}`);
  const data = await handleResponse(res);
  return data.items || [];
}

export async function createItem(payload) {
  const res = await fetch(`${API_URL}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(res);
  return data.item;
}
