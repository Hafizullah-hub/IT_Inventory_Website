// frontend/src/services/api.js
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api(?:\/assets)?$/i, '');
const API_BASE = `${API_ORIGIN}/api/assets`;
const JPEG_OPTIMIZE_THRESHOLD = 1024 * 1024;
const JPEG_MAX_DIMENSION = 1920;

async function optimizeAssetImage(file) {
  if (
    file.type !== 'image/jpeg' ||
    file.size <= JPEG_OPTIMIZE_THRESHOLD ||
    typeof createImageBitmap !== 'function'
  ) {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, JPEG_MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not prepare the image for upload.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const compressed = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Could not compress the image for upload.'));
        },
        'image/jpeg',
        0.82
      );
    });

    if (compressed.size >= file.size * 0.9) return file;
    return new File([compressed], file.name, {
      type: 'image/jpeg',
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}

export const AssetService = {
  async getAssets(params = {}) {
    const query = new URLSearchParams(params).toString();
    let res;
    try {
      res = await fetch(`${API_BASE}?${query}`, { cache: 'no-store' });
    } catch {
      throw new Error(
        'Cannot connect to the inventory API. Check the backend service and NEXT_PUBLIC_API_URL.'
      );
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(
        errData.message || `Backend returned HTTP ${res.status} (${res.statusText}) at ${API_BASE}`
      );
    }
    return res.json();
  },

  async aiSearch(prompt) {
    const res = await fetch(`${API_BASE}/ai-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `AI search failed (HTTP ${res.status})`);
    return data;
  },

  async getAssetById(id) {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Asset not found');
    return res.json();
  },

  async createAsset(payload) {
    let res;
    try {
      res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      throw new Error(
        `Cannot reach the asset API at ${API_BASE}. Check NEXT_PUBLIC_API_URL and the backend service. ${error.message}`
      );
    }

    const responseText = await res.text();
    let data = {};
    try {
      data = JSON.parse(responseText);
    } catch {
      const detail = responseText
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 240);
      data = detail ? { message: detail } : {};
    }
    if (!res.ok) {
      const detail = data.message || data.error || 'No response details were returned.';
      throw new Error(
        `Asset API returned HTTP ${res.status} (${res.statusText}): ${detail}`
      );
    }
    if (!data || typeof data !== 'object' || !data.data?._id) {
      throw new Error(
        `Asset API returned an unexpected response (HTTP ${res.status}). Check the backend route and deployment.`
      );
    }
    return data;
  },

  async updateAsset(id, payload) {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Failed to update asset');
    return data;
  },

  getAssetImageUrl(id, version) {
    const url = `${API_BASE}/${encodeURIComponent(id)}/image`;
    return version ? `${url}?v=${encodeURIComponent(version)}` : url;
  },

  getPhotoUrl(fileId) {
    return `${API_ORIGIN}/api/photos/${encodeURIComponent(fileId)}`;
  },

  uploadAssetPhoto(assetId, file, onProgress = () => {}, isPrimary = false, onSlow = () => {}) {
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      const startedAt = Date.now();
      const slowTimer = setTimeout(onSlow, 8000);
      const body = new FormData();
      body.append('photos', file);
      body.append('isPrimary', String(isPrimary));
      request.open('POST', `${API_BASE}/${encodeURIComponent(assetId)}/photos`);
      request.timeout = 120000;
      const clearSlowTimer = () => clearTimeout(slowTimer);
      request.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      });
      request.addEventListener('load', () => {
        clearSlowTimer();
        let data = {};
        try {
          data = JSON.parse(request.responseText);
        } catch {
          data = {};
        }
        if (request.status >= 200 && request.status < 300) {
          resolve(data);
          return;
        }
        reject(new Error(data.message || `Photo upload failed (HTTP ${request.status}).`));
      });
      request.addEventListener('error', () => {
        clearSlowTimer();
        const wokeMessage = Date.now() - startedAt > 8000
          ? 'The backend may be waking from its free-tier sleep. Please wait a moment and retry.'
          : 'Could not connect to the backend. Check the connection and retry.';
        reject(new Error(wokeMessage));
      });
      request.addEventListener('timeout', () => {
        clearSlowTimer();
        reject(new Error('The backend is taking longer than usual to respond. It may be waking up; please retry.'));
      });
      request.send(body);
    });
  },

  async setPrimaryAssetPhoto(assetId, fileId) {
    const res = await fetch(
      `${API_BASE}/${encodeURIComponent(assetId)}/photos/${encodeURIComponent(fileId)}/primary`,
      { method: 'PATCH' }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Could not set the primary photo.');
    return data;
  },

  async deleteAssetPhoto(assetId, fileId) {
    const res = await fetch(
      `${API_BASE}/${encodeURIComponent(assetId)}/photos/${encodeURIComponent(fileId)}`,
      { method: 'DELETE' }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Could not remove the photo.');
    return data;
  },

  async uploadAssetImage(id, file) {
    const uploadFile = await optimizeAssetImage(file);
    const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}/image`, {
      method: 'PUT',
      headers: { 'Content-Type': uploadFile.type },
      body: uploadFile,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Failed to upload asset photo');
    return data;
  },

  async deleteAssetImage(id) {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}/image`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Failed to remove asset photo');
    return data;
  },

  async deleteAsset(id) {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete asset');
    return res.json();
  },
};
