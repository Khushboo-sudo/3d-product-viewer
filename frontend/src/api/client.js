const API_BASE = import.meta.env.VITE_API_URL || '';

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function uploadModelFile(file) {
  const formData = new FormData();
  formData.append('model', file);

  const res = await fetch(`${API_BASE}/api/models/upload`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function fetchUploadedModels() {
  const res = await fetch(`${API_BASE}/api/models`);
  return handleResponse(res);
}

export async function saveViewerSettings(payload) {
  const res = await fetch(`${API_BASE}/api/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function fetchViewerSettings() {
  const res = await fetch(`${API_BASE}/api/settings`);
  return handleResponse(res);
}

export async function deleteViewerSetting(id) {
  const res = await fetch(`${API_BASE}/api/settings/${id}`, {
    method: 'DELETE',
  });
  return handleResponse(res);
}

export async function checkHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  return handleResponse(res);
}

export function resolveModelUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  return `${API_BASE}${url}`;
}
