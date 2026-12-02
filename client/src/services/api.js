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

export async function fetchItems(filters = {}) {
  const normalized = typeof filters === 'string' ? { type: filters } : filters;
  const params = new URLSearchParams();
  if (normalized.type) params.set('type', normalized.type);
  if (normalized.category) params.set('category', normalized.category);
  if (normalized.location?.trim()) params.set('location', normalized.location.trim());
  if (normalized.search?.trim()) params.set('search', normalized.search.trim());

  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${API_URL}/items${query}`);
  const data = await handleResponse(res);
  return data.items || [];
}

export async function fetchItemById(id) {
  const res = await fetch(`${API_URL}/items/${encodeURIComponent(id)}`);
  return handleResponse(res);
}

export async function createItem(payload) {
  const res = await fetch(`${API_URL}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function submitClaim(itemId, payload) {
  const res = await fetch(`${API_URL}/items/${encodeURIComponent(itemId)}/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function fetchItemClaims(itemId, reviewCode) {
  const res = await fetch(`${API_URL}/items/${encodeURIComponent(itemId)}/claims`, {
    headers: {
      'x-review-code': reviewCode,
    },
  });
  return handleResponse(res);
}

export async function reviewClaim(claimId, { status, rejectionReason = '', reviewCode }) {
  const res = await fetch(`${API_URL}/claims/${encodeURIComponent(claimId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-review-code': reviewCode,
    },
    body: JSON.stringify({ status, rejectionReason }),
  });
  return handleResponse(res);
}

export async function fetchClaimStatus(claimId) {
  const res = await fetch(`${API_URL}/claims/${encodeURIComponent(claimId)}/status`);
  return handleResponse(res);
}

export async function confirmItemHandover(itemId, reviewCode) {
  const res = await fetch(`${API_URL}/items/${encodeURIComponent(itemId)}/handover`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-review-code': reviewCode,
    },
  });
  return handleResponse(res);
}

export async function confirmClaimReceipt(claimId) {
  const res = await fetch(`${API_URL}/claims/${encodeURIComponent(claimId)}/confirm-receipt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  return handleResponse(res);
}
